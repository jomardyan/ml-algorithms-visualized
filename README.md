# Machine Learning Algorithms Visualized

An interactive, dependency-free learning project that explains thirteen foundational machine learning algorithms through browser-native graphics.

## Included algorithms

1. Linear Regression
2. Logistic Regression
3. Decision Tree
4. Random Forest
5. K-Nearest Neighbors
6. Support Vector Machine
7. K-Means Clustering
8. Principal Component Analysis
9. Gradient Boosting
10. Neural Networks
11. Naive Bayes
12. DBSCAN
13. Hierarchical Clustering

## What each visualization shows

Each module separates the algorithm into four practical parts.

- The input data
- The learning or optimization process
- The resulting model structure
- The final prediction, cluster, projection, or activation

Interactive controls let the learner change key parameters such as noise, classification threshold, tree depth, number of trees, number of neighbors, cluster count, boosting rounds, and neural-network input values.

## Run locally

No package installation is required.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a browser.

You may also open `index.html` directly, although a local web server gives more consistent browser behavior.

## Repository structure

```text
MachineLearningVisualized/
├── index.html
├── styles.css
├── app.js
├── README.md
├── CONTRIBUTING.md
├── LICENSE
└── assets/
    └── overview.svg
```

## Learning objective

The project prioritizes intuition over production-grade implementation. The diagrams use small synthetic datasets and simplified optimization steps so the learner can see the central mechanism of each algorithm.

## Technology

- HTML5
- CSS3
- JavaScript
- Canvas 2D API
- SVG

## License

MIT
