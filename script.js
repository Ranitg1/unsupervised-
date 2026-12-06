// =========================================================
// MICROSEGMENT DASHBOARD JAVASCRIPT
// =========================================================


document.addEventListener(
    "DOMContentLoaded",
    function () {

        setupNavigation();

        setupWorkflow();

        setupRunAnalysis();

        loadDashboard();

    }
);



// =========================================================
// NAVIGATION
// =========================================================

function setupNavigation() {

    const navItems =
        document.querySelectorAll(
            ".nav-item"
        );


    navItems.forEach(
        function (item) {

            item.addEventListener(
                "click",
                function () {

                    const target =
                        this.dataset.target;


                    showSection(
                        target
                    );

                }
            );

        }
    );

}



// =========================================================
// SHOW SECTION
// =========================================================

function showSection(
    target
) {

    const sections =
        document.querySelectorAll(
            ".page-section"
        );


    sections.forEach(
        function (section) {

            section.style.display =
                "none";

        }
    );


    const selected =
        document.getElementById(
            target
        );


    if (selected) {

        selected.style.display =
            "block";

    }


    const navItems =
        document.querySelectorAll(
            ".nav-item"
        );


    navItems.forEach(
        function (item) {

            item.classList.remove(
                "active"
            );


            if (
                item.dataset.target ===
                target
            ) {

                item.classList.add(
                    "active"
                );

            }

        }
    );


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });


    // Refresh Plotly graph when returning
    // to Overview

    if (
        target === "overview"
    ) {

        setTimeout(
            function () {

                window.dispatchEvent(
                    new Event("resize")
                );

            },
            300
        );

    }

}



// =========================================================
// WORKFLOW BUTTONS
// =========================================================

function setupWorkflow() {

    const steps =
        document.querySelectorAll(
            ".workflow-step"
        );


    steps.forEach(
        function (step) {

            step.addEventListener(
                "click",
                function () {

                    const target =
                        this.dataset.workflow;


                    if (
                        target === "dataset"
                    ) {

                        showSection(
                            "dataset"
                        );

                    }


                    else if (
                        target === "kmeans"
                    ) {

                        showSection(
                            "cluster"
                        );

                    }


                    else {

                        showSection(
                            "model"
                        );


                        let element = null;


                        if (
                            target ===
                            "features"
                        ) {

                            element =
                                document.getElementById(
                                    "featureBlock"
                                );

                        }


                        if (
                            target ===
                            "scaling"
                        ) {

                            element =
                                document.getElementById(
                                    "scalingBlock"
                                );

                        }


                        if (
                            target ===
                            "pca"
                        ) {

                            element =
                                document.getElementById(
                                    "pcaBlock"
                                );

                        }


                        setTimeout(
                            function () {

                                if (element) {

                                    element.scrollIntoView({

                                        behavior:
                                            "smooth",

                                        block:
                                            "center"

                                    });


                                    element.style.transition =
                                        "box-shadow 0.3s ease, border-color 0.3s ease";


                                    element.style.borderColor =
                                        "#6366f1";


                                    element.style.boxShadow =
                                        "0 0 0 4px rgba(99,102,241,0.08)";


                                    setTimeout(
                                        function () {

                                            element.style.borderColor =
                                                "";

                                            element.style.boxShadow =
                                                "";

                                        },
                                        1800
                                    );

                                }

                            },
                            350
                        );

                    }

                }
            );

        }
    );

}



// =========================================================
// RUN ANALYSIS
// =========================================================

function setupRunAnalysis() {

    const button =
        document.getElementById(
            "runAnalysis"
        );


    if (!button) {
        return;
    }


    button.addEventListener(
        "click",
        async function () {

            const original =
                this.innerHTML;


            this.innerHTML =
                "<span>⟳</span> Running...";


            this.disabled =
                true;


            try {

                await loadDashboard();

            }

            catch (error) {

                console.error(
                    error
                );

            }

            finally {

                this.innerHTML =
                    original;

                this.disabled =
                    false;

            }

        }
    );

}



// =========================================================
// LOAD DASHBOARD
// =========================================================

async function loadDashboard() {

    try {

        const response =
            await fetch(
                "/api/data"
            );


        const data =
            await response.json();


        console.log(
            "API Response:",
            data
        );


        if (
            !response.ok ||
            data.success === false
        ) {

            throw new Error(
                data.error ||
                "API request failed"
            );

        }


        // =================================================
        // KPI
        // =================================================

        setText(
            "totalBusinesses",
            data.total_customers ||
            data.total_businesses ||
            0
        );


        setText(
            "totalClusters",
            data.clusters ||
            0
        );


        setText(
            "silhouette",
            data.silhouette_score ??
            "0.000"
        );


        setText(
            "modelSilhouette",
            data.silhouette_score ??
            "0.000"
        );


        setText(
            "modelClusters",
            data.clusters ||
            0
        );



        // =================================================
        // GRAPH
        // =================================================

        if (
            data.graph
        ) {

            const graph =
                JSON.parse(
                    data.graph
                );


            const graphElement =
                document.getElementById(
                    "clusterGraph"
                );


            if (
                graphElement
            ) {

                Plotly.react(

                    graphElement,

                    graph.data,

                    graph.layout,

                    {
                        responsive: true,

                        displayModeBar:
                            false

                    }

                );

            }

        }



        // =================================================
        // CLUSTER CARDS
        // =================================================

        createClusterCards(
            data.summary
        );



        // =================================================
        // DATASET
        // =================================================

        createDatasetTable(
            data.preview
        );



        // =================================================
        // FEATURES
        // =================================================

        createFeatures(
            data.features
        );


        console.log(
            "Dashboard loaded successfully."
        );

    }


    catch (error) {

        console.error(
            "Dashboard Error:",
            error
        );


        showError(
            error.message
        );

    }

}



// =========================================================
// SET TEXT
// =========================================================

function setText(
    id,
    value
) {

    const element =
        document.getElementById(
            id
        );


    if (element) {

        element.textContent =
            value ?? "0";

    }

}



// =========================================================
// CLUSTER CARDS
// =========================================================

function createClusterCards(
    summary
) {

    if (!summary) {
        return;
    }


    const containers = [

        document.getElementById(
            "clusterCards"
        ),

        document.getElementById(
            "clusterAnalysisCards"
        )

    ];


    containers.forEach(
        function (container) {

            if (!container) {
                return;
            }


            container.innerHTML =
                "";


            summary.forEach(
                function (cluster) {

                    const card =
                        document.createElement(
                            "div"
                        );


                    card.className =
                        "cluster-card";


                    card.innerHTML = `

                        <div class="cluster-card-header">

                            <h3>
                                ${cluster.cluster}
                            </h3>

                            <span>
                                ${cluster.percentage}%
                            </span>

                        </div>

                        <div class="cluster-count">

                            ${cluster.count}

                        </div>

                        <p>
                            Customers in this cluster
                        </p>

                    `;


                    container.appendChild(
                        card
                    );

                }
            );

        }
    );

}



// =========================================================
// DATASET TABLE
// =========================================================

function createDatasetTable(
    data
) {

    const table =
        document.getElementById(
            "dataTable"
        );


    if (
        !table ||
        !data ||
        !data.length
    ) {

        return;

    }


    const columns =
        Object.keys(
            data[0]
        );


    let html =
        "<thead><tr>";


    columns.forEach(
        function (column) {

            html +=
                `<th>${escapeHTML(column)}</th>`;

        }
    );


    html +=
        "</tr></thead>";


    html +=
        "<tbody>";


    data.forEach(
        function (row) {

            html +=
                "<tr>";


            columns.forEach(
                function (column) {

                    html +=
                        `<td>${escapeHTML(
                            String(
                                row[column] ??
                                ""
                            )
                        )}</td>`;

                }
            );


            html +=
                "</tr>";

        }
    );


    html +=
        "</tbody>";


    table.innerHTML =
        html;

}



// =========================================================
// FEATURES
// =========================================================

function createFeatures(
    features
) {

    const container =
        document.getElementById(
            "features"
        );


    if (
        !container ||
        !features
    ) {

        return;

    }


    container.innerHTML =
        "";


    features.forEach(
        function (feature) {

            const tag =
                document.createElement(
                    "span"
                );


            tag.className =
                "feature-tag";


            tag.textContent =
                feature;


            container.appendChild(
                tag
            );

        }
    );

}



// =========================================================
// ESCAPE HTML
// =========================================================

function escapeHTML(
    text
) {

    return text
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}



// =========================================================
// ERROR
// =========================================================

function showError(
    message
) {

    const old =
        document.querySelector(
            ".dashboard-error"
        );


    if (old) {
        old.remove();
    }


    const error =
        document.createElement(
            "div"
        );


    error.className =
        "dashboard-error";


    error.innerHTML = `

        <strong>
            Dashboard Error
        </strong>

        <br><br>

        ${escapeHTML(
            message
        )}

    `;


    document.body.appendChild(
        error
    );


    setTimeout(
        function () {

            error.remove();

        },
        8000
    );

}