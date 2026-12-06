from flask import Flask, render_template, jsonify
import pandas as pd
import numpy as np

from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score

import plotly.express as px
import plotly.utils

import json
import os


app = Flask(__name__)


# ============================================================
# CONFIGURATION
# ============================================================

CSV_FILE = "Shopping Mall Customer Segmentation Data .csv"

NUMBER_OF_CLUSTERS = 3


# ============================================================
# LOAD DATASET
# ============================================================

def load_dataset():

    if not os.path.exists(CSV_FILE):

        raise FileNotFoundError(
            f"Dataset not found: {CSV_FILE}"
        )

    df = pd.read_csv(CSV_FILE)

    # Remove unnecessary spaces from column names
    df.columns = df.columns.str.strip()

    # Remove completely empty rows
    df = df.dropna(how="all")

    return df


# ============================================================
# FIND NUMERICAL FEATURES
# ============================================================

def get_features(df):

    numeric_columns = df.select_dtypes(
        include=np.number
    ).columns.tolist()

    # Remove ID columns
    features = []

    for column in numeric_columns:

        column_lower = column.lower()

        if "id" not in column_lower:

            features.append(column)

    # If less than two features are available
    if len(features) < 2:

        raise ValueError(
            "The dataset must contain at least two numerical features."
        )

    # Use maximum 5 features
    features = features[:5]

    return features


# ============================================================
# CLUSTERING
# ============================================================

def perform_clustering():

    df = load_dataset()

    features = get_features(df)

    # Copy feature data
    X = df[features].copy()

    # Convert everything to numeric
    for column in features:

        X[column] = pd.to_numeric(
            X[column],
            errors="coerce"
        )

    # Replace missing values with median
    X = X.fillna(X.median())

    # Standardization
    scaler = StandardScaler()

    X_scaled = scaler.fit_transform(X)

    # K-Means
    kmeans = KMeans(
        n_clusters=NUMBER_OF_CLUSTERS,
        random_state=42,
        n_init=10
    )

    df["Cluster"] = kmeans.fit_predict(
        X_scaled
    )

    # Silhouette score
    if len(set(df["Cluster"])) > 1:

        score = silhouette_score(
            X_scaled,
            df["Cluster"]
        )

    else:

        score = 0

    # ========================================================
    # PCA FOR VISUALIZATION
    # ========================================================

    pca = PCA(
        n_components=2
    )

    pca_result = pca.fit_transform(
        X_scaled
    )

    df["PCA1"] = pca_result[:, 0]

    df["PCA2"] = pca_result[:, 1]

    return df, features, score


# ============================================================
# CLUSTER NAMES
# ============================================================

def get_cluster_name(cluster_number):

    names = {

        0: "Cluster 1",

        1: "Cluster 2",

        2: "Cluster 3",

        3: "Cluster 4",

        4: "Cluster 5"

    }

    return names.get(
        int(cluster_number),
        f"Cluster {int(cluster_number) + 1}"
    )


# ============================================================
# HOME PAGE
# ============================================================

@app.route("/")
def home():

    return render_template(
        "index.html"
    )


# ============================================================
# API DATA
# ============================================================

@app.route("/api/data")
def api_data():

    try:

        # ----------------------------------------------------
        # RUN MODEL
        # ----------------------------------------------------

        df, features, silhouette = perform_clustering()


        # ----------------------------------------------------
        # CLUSTER COUNTS
        # ----------------------------------------------------

        cluster_counts_raw = (
            df["Cluster"]
            .value_counts()
            .sort_index()
        )


        cluster_counts = {}

        for cluster, count in cluster_counts_raw.items():

            cluster_name = get_cluster_name(
                cluster
            )

            cluster_counts[
                cluster_name
            ] = int(count)


        # ----------------------------------------------------
        # ADD CLUSTER NAMES
        # ----------------------------------------------------

        df["Cluster_Name"] = df[
            "Cluster"
        ].apply(
            get_cluster_name
        )


        # ----------------------------------------------------
        # CREATE CLUSTER SUMMARY
        # ----------------------------------------------------

        summary = []

        for cluster in sorted(
            df["Cluster"].unique()
        ):

            cluster_data = df[
                df["Cluster"] == cluster
            ]

            summary.append({

                "cluster": get_cluster_name(
                    cluster
                ),

                "count": int(
                    len(cluster_data)
                ),

                "percentage": round(
                    len(cluster_data)
                    / len(df)
                    * 100,
                    2
                )

            })


        # ----------------------------------------------------
        # PCA SCATTER PLOT
        # ----------------------------------------------------

        fig = px.scatter(

            df,

            x="PCA1",

            y="PCA2",

            color="Cluster_Name",

            hover_data=features,

            title="K-Means Customer Segmentation",

            labels={

                "PCA1": "Principal Component 1",

                "PCA2": "Principal Component 2",

                "Cluster_Name": "Cluster"

            }

        )


        # Improve graph appearance
        fig.update_layout(

            template="plotly_white",

            margin=dict(
                l=20,
                r=20,
                t=60,
                b=20
            ),

            legend_title="Customer Cluster"

        )


        graph = json.dumps(
            fig,
            cls=plotly.utils.PlotlyJSONEncoder
        )


        # ----------------------------------------------------
        # DATASET PREVIEW
        # ----------------------------------------------------

        preview_df = df.drop(
            columns=[
                "PCA1",
                "PCA2"
            ],
            errors="ignore"
        )


        # Replace NaN values
        preview_df = preview_df.fillna("")


        preview = preview_df.head(
            20
        ).to_dict(
            orient="records"
        )


        # ----------------------------------------------------
        # DATASET INFORMATION
        # ----------------------------------------------------

        dataset_columns = list(
            df.columns
        )


        # ----------------------------------------------------
        # RESPONSE
        # ----------------------------------------------------

        response = {

            "success": True,

            "total_businesses": int(
                len(df)
            ),

            "total_customers": int(
                len(df)
            ),

            "clusters": NUMBER_OF_CLUSTERS,

            "silhouette_score": round(
                float(silhouette),
                3
            ),

            "features": features,

            "columns": dataset_columns,

            "cluster_counts": cluster_counts,

            "summary": summary,

            "graph": graph,

            "preview": preview

        }


        return jsonify(
            response
        )


    except Exception as e:

        print(
            "\nERROR:",
            str(e)
        )

        return jsonify({

            "success": False,

            "error": str(e)

        }), 500


# ============================================================
# DATASET API
# ============================================================

@app.route("/api/dataset")
def dataset():

    try:

        df = load_dataset()

        df = df.fillna("")

        return jsonify({

            "success": True,

            "rows": len(df),

            "columns": list(
                df.columns
            ),

            "data": df.head(
                100
            ).to_dict(
                orient="records"
            )

        })


    except Exception as e:

        return jsonify({

            "success": False,

            "error": str(e)

        }), 500


# ============================================================
# MODEL INFORMATION API
# ============================================================

@app.route("/api/model")
def model_information():

    try:

        df, features, silhouette = perform_clustering()

        return jsonify({

            "success": True,

            "algorithm": "K-Means",

            "clusters": NUMBER_OF_CLUSTERS,

            "features": features,

            "scaling": "StandardScaler",

            "dimensionality_reduction": "PCA",

            "evaluation_metric": "Silhouette Score",

            "silhouette_score": round(
                float(silhouette),
                3
            ),

            "dataset_size": len(df)

        })


    except Exception as e:

        return jsonify({

            "success": False,

            "error": str(e)

        }), 500


# ============================================================
# RUN APPLICATION
# ============================================================

if __name__ == "__main__":

    print()
    print("=" * 60)
    print("        MICROSEGMENT - K-MEANS DASHBOARD")
    print("=" * 60)
    print()
    print(
        "Dataset:",
        CSV_FILE
    )
    print(
        "Clusters:",
        NUMBER_OF_CLUSTERS
    )
    print()
    print(
        "Open the application at:"
    )
    print(
        "http://127.0.0.1:5000"
    )
    print()
    print("=" * 60)
    print()

    app.run(

        host="127.0.0.1",

        port=5000,

        debug=True

    )