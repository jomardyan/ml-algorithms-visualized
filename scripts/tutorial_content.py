"""Practical library tutorials used by the generated algorithm guides."""

from __future__ import annotations


PRACTICAL_TUTORIALS = {
    "Linear Regression": {
        "library": "scikit-learn",
        "install": "python -m pip install numpy scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html",
        "why": "LinearRegression provides a dependable ordinary least-squares implementation with familiar fit and predict methods.",
        "code": """import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(7)
X = rng.uniform(0, 10, (240, 1))
y = 4.2 * X[:, 0] + 8 + rng.normal(0, 3, len(X))
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42
)

model = LinearRegression().fit(X_train, y_train)
prediction = model.predict(X_test)
print("slope:", model.coef_[0], "intercept:", model.intercept_)
print("MAE:", mean_absolute_error(y_test, prediction))
print("R²:", r2_score(y_test, prediction))""",
        "evaluate": [
            "Report MAE in the target’s original units and R² as a scale-free goodness-of-fit summary.",
            "Plot residuals against predictions; visible curves or funnels indicate violated linearity or constant-variance assumptions.",
        ],
        "pitfalls": [
            "Do not interpret correlation as causation.",
            "Outliers can move the fitted line substantially; inspect influential observations.",
            "Evaluate on held-out data instead of reporting training fit alone.",
        ],
    },
    "Logistic Regression": {
        "library": "scikit-learn",
        "install": "python -m pip install numpy scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html",
        "why": "A scaling pipeline plus LogisticRegression is a strong, interpretable baseline for binary classification.",
        "code": """import numpy as np
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = make_classification(
    n_samples=600, n_features=8, n_informative=5, random_state=7
)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42
)
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
model.fit(X_train, y_train)
probability = model.predict_proba(X_test)[:, 1]
prediction = (probability >= 0.5).astype(int)
print("accuracy:", accuracy_score(y_test, prediction))
print("ROC AUC:", roc_auc_score(y_test, probability))""",
        "evaluate": [
            "Use ROC AUC or precision-recall AUC for ranking quality and inspect calibration when probabilities drive decisions.",
            "Choose the classification threshold from business costs rather than assuming 0.5 is always optimal.",
        ],
        "pitfalls": [
            "Scale features when regularization is active so coefficients receive comparable penalties.",
            "Accuracy can hide poor performance on an imbalanced minority class.",
            "Strong nonlinear relationships require feature engineering or a more flexible model.",
        ],
    },
    "Decision Tree": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html",
        "why": "DecisionTreeClassifier exposes depth, leaf-size, pruning, and feature-importance controls while preserving readable rules.",
        "code": """from sklearn.datasets import load_breast_cancer
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

X, y = load_breast_cancer(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42
)
model = DecisionTreeClassifier(
    max_depth=4, min_samples_leaf=8, random_state=42
)
model.fit(X_train, y_train)
print(classification_report(y_test, model.predict(X_test)))
print(export_text(model, max_depth=2))""",
        "evaluate": [
            "Compare train and validation performance while increasing depth to identify overfitting.",
            "Inspect leaf sample counts and class distributions, not only aggregate accuracy.",
        ],
        "pitfalls": [
            "Unrestricted trees memorize noise and produce unstable rules.",
            "Impurity-based feature importance can favor high-cardinality features.",
            "Small data changes can alter the selected split structure.",
        ],
    },
    "Random Forest": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html",
        "why": "RandomForestClassifier combines bootstrapping, randomized feature subsets, parallel training, and out-of-bag evaluation.",
        "code": """from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

X, y = load_wine(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42
)
model = RandomForestClassifier(
    n_estimators=300, min_samples_leaf=2, oob_score=True,
    n_jobs=-1, random_state=42
)
model.fit(X_train, y_train)
print("out-of-bag score:", model.oob_score_)
print(classification_report(y_test, model.predict(X_test)))""",
        "evaluate": [
            "Compare out-of-bag and held-out scores; a large gap can reveal distribution shift or leakage.",
            "Use permutation importance on validation data for a less biased importance estimate.",
        ],
        "pitfalls": [
            "More trees reduce variance but do not correct biased labels or leakage.",
            "Large forests consume substantial memory and can slow inference.",
            "Default class weighting may underperform on imbalanced outcomes.",
        ],
    },
    "K-Nearest Neighbors": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsClassifier.html",
        "why": "KNeighborsClassifier handles distance calculation, neighbor weighting, and efficient search backends behind a standard estimator interface.",
        "code": """from sklearn.datasets import load_iris
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42
)
model = make_pipeline(
    StandardScaler(),
    KNeighborsClassifier(n_neighbors=7, weights="distance"),
)
model.fit(X_train, y_train)
print(classification_report(y_test, model.predict(X_test)))""",
        "evaluate": [
            "Tune k with cross-validation and track both predictive quality and inference latency.",
            "Inspect neighbor distances for uncertain queries; distant neighbors suggest poor local support.",
        ],
        "pitfalls": [
            "Unscaled features dominate Euclidean distance.",
            "Prediction becomes expensive as the stored training set grows.",
            "Distance loses discrimination in very high-dimensional spaces.",
        ],
    },
    "Support Vector Machine": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.svm.SVC.html",
        "why": "SVC offers linear and kernel decision boundaries with explicit margin regularization through C.",
        "code": """from sklearn.datasets import make_moons
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

X, y = make_moons(n_samples=500, noise=0.22, random_state=7)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, stratify=y, random_state=42
)
model = make_pipeline(
    StandardScaler(),
    SVC(C=2.0, kernel="rbf", gamma="scale"),
)
model.fit(X_train, y_train)
print(classification_report(y_test, model.predict(X_test)))""",
        "evaluate": [
            "Cross-validate C and kernel parameters together because they control different aspects of boundary flexibility.",
            "Inspect class-specific precision and recall, especially when classes overlap.",
        ],
        "pitfalls": [
            "RBF SVC training scales poorly to very large sample counts.",
            "Feature scaling is essential for distance-based kernels.",
            "Probability estimates require extra calibration work and training time.",
        ],
    },
    "K-Means Clustering": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html",
        "why": "KMeans provides robust centroid initialization, repeated starts, convergence checks, and inertia reporting.",
        "code": """from sklearn.cluster import KMeans
from sklearn.datasets import make_blobs
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

X, _ = make_blobs(
    n_samples=600, centers=4, cluster_std=1.1, random_state=7
)
X = StandardScaler().fit_transform(X)
model = KMeans(n_clusters=4, n_init="auto", random_state=42)
labels = model.fit_predict(X)
print("inertia:", model.inertia_)
print("silhouette:", silhouette_score(X, labels))
print("centroids:", model.cluster_centers_)""",
        "evaluate": [
            "Compare silhouette score and inertia across plausible values of k.",
            "Run several random seeds and verify that the solution is stable.",
        ],
        "pitfalls": [
            "K-means assumes roughly spherical clusters under Euclidean distance.",
            "Scaling changes the geometry and therefore the cluster assignments.",
            "A low inertia always improves with larger k, so it is not sufficient alone.",
        ],
    },
    "Principal Component Analysis": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html",
        "why": "PCA computes stable components and exposes explained-variance ratios for selecting a useful reduced dimension.",
        "code": """from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

X, _ = load_digits(return_X_y=True)
X_scaled = StandardScaler().fit_transform(X)
pca = PCA(n_components=0.95, svd_solver="full")
Z = pca.fit_transform(X_scaled)
print("original dimensions:", X.shape[1])
print("retained dimensions:", Z.shape[1])
print("variance retained:", pca.explained_variance_ratio_.sum())
X_reconstructed = pca.inverse_transform(Z)
print("reconstruction MSE:", ((X_scaled - X_reconstructed) ** 2).mean())""",
        "evaluate": [
            "Choose component count from cumulative explained variance and downstream validation performance.",
            "Check reconstruction error when dimensionality reduction is used for compression.",
        ],
        "pitfalls": [
            "PCA captures variance, not necessarily task-relevant information.",
            "Results are sensitive to feature scale unless units are already comparable.",
            "Component signs are arbitrary and do not change the represented subspace.",
        ],
    },
    "Gradient Boosting": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.GradientBoostingRegressor.html",
        "why": "GradientBoostingRegressor exposes the sequential residual-fitting process with learning-rate and tree-complexity controls.",
        "code": """from sklearn.datasets import make_regression
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

X, y = make_regression(
    n_samples=900, n_features=12, noise=12, random_state=7
)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42
)
model = GradientBoostingRegressor(
    n_estimators=250, learning_rate=0.05,
    max_depth=2, loss="huber", random_state=42,
)
model.fit(X_train, y_train)
print("test MAE:", mean_absolute_error(y_test, model.predict(X_test)))""",
        "evaluate": [
            "Track validation loss by boosting stage to detect when additional learners begin overfitting.",
            "Tune learning rate and estimator count together; smaller steps generally need more trees.",
        ],
        "pitfalls": [
            "Deep weak learners can turn boosting into a high-variance model.",
            "Sequential training is harder to parallelize than random forests.",
            "Noisy labels can be repeatedly emphasized by later learners.",
        ],
    },
    "Neural Networks": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/tutorials/beginner/basics/intro.html",
        "why": "PyTorch provides tensors, automatic differentiation, modules, optimizers, and accelerators in one widely used deep-learning workflow.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
X = torch.randn(800, 2)
y = ((X[:, 0] * X[:, 1]) > 0).float().unsqueeze(1)
model = nn.Sequential(
    nn.Linear(2, 16), nn.ReLU(),
    nn.Linear(16, 8), nn.ReLU(),
    nn.Linear(8, 1),
)
loss_fn = nn.BCEWithLogitsLoss()
optimizer = torch.optim.Adam(model.parameters(), lr=0.02)

for _ in range(400):
    optimizer.zero_grad()
    loss = loss_fn(model(X), y)
    loss.backward()
    optimizer.step()

with torch.no_grad():
    prediction = (model(X).sigmoid() >= 0.5).float()
    print("accuracy:", (prediction == y).float().mean().item())""",
        "evaluate": [
            "Keep a validation split and plot both training and validation loss by epoch.",
            "Inspect class-specific metrics and calibration for probabilistic outputs.",
        ],
        "pitfalls": [
            "Calling model outputs probabilities before applying the correct activation leads to mistakes.",
            "Training and evaluation modes differ for dropout and batch normalization.",
            "A larger network can memorize data without learning a generalizable pattern.",
        ],
    },
    "Naive Bayes": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.naive_bayes.GaussianNB.html",
        "why": "GaussianNB is a fast probabilistic baseline for continuous features with class-specific Gaussian likelihoods.",
        "code": """from sklearn.datasets import load_wine
from sklearn.metrics import classification_report, log_loss
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB

X, y = load_wine(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, stratify=y, random_state=42
)
model = GaussianNB(var_smoothing=1e-9).fit(X_train, y_train)
probability = model.predict_proba(X_test)
print(classification_report(y_test, model.predict(X_test)))
print("log loss:", log_loss(y_test, probability))""",
        "evaluate": [
            "Use log loss to assess probability quality in addition to classification accuracy.",
            "Inspect feature distributions within each class to judge the Gaussian assumption.",
        ],
        "pitfalls": [
            "Strongly dependent features can make posterior probabilities overconfident.",
            "Use MultinomialNB or BernoulliNB instead for count or binary features.",
            "Tiny class samples produce unreliable likelihood estimates.",
        ],
    },
    "DBSCAN": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.DBSCAN.html",
        "why": "DBSCAN labels density-connected clusters and noise directly, without requiring a cluster count.",
        "code": """import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.datasets import make_moons
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

X, _ = make_moons(n_samples=700, noise=0.08, random_state=7)
X = StandardScaler().fit_transform(X)
labels = DBSCAN(eps=0.22, min_samples=8).fit_predict(X)
cluster_labels = set(labels) - {-1}
mask = labels != -1
print("clusters:", len(cluster_labels))
print("noise points:", np.sum(~mask))
if len(cluster_labels) > 1:
    print("silhouette:", silhouette_score(X[mask], labels[mask]))""",
        "evaluate": [
            "Report both cluster count and noise fraction while varying ε and min_samples.",
            "Use a k-distance plot as a diagnostic starting point for ε.",
        ],
        "pitfalls": [
            "A single ε struggles when clusters have very different densities.",
            "Feature scaling and the distance metric directly define neighborhoods.",
            "Silhouette score can be misleading when many observations are marked as noise.",
        ],
    },
    "Hierarchical Clustering": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.AgglomerativeClustering.html",
        "why": "AgglomerativeClustering supports common linkage rules, distance metrics, and either a cluster count or distance threshold.",
        "code": """from sklearn.cluster import AgglomerativeClustering
from sklearn.datasets import make_blobs
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

X, _ = make_blobs(
    n_samples=500, centers=4, cluster_std=0.9, random_state=7
)
X = StandardScaler().fit_transform(X)
model = AgglomerativeClustering(n_clusters=4, linkage="ward")
labels = model.fit_predict(X)
print("cluster sizes:", [(labels == i).sum() for i in set(labels)])
print("silhouette:", silhouette_score(X, labels))""",
        "evaluate": [
            "Compare linkage choices and inspect whether cluster assignments remain stable.",
            "Use a dendrogram or distance threshold when the hierarchy matters more than one fixed partition.",
        ],
        "pitfalls": [
            "Ward linkage requires Euclidean distance.",
            "Agglomerative clustering can be costly for very large datasets.",
            "Early merges cannot be undone later in the hierarchy.",
        ],
    },
    "Ridge Regression": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.Ridge.html",
        "why": "A StandardScaler and Ridge pipeline makes coefficient shrinkage reproducible and prevents preprocessing leakage.",
        "code": """from sklearn.datasets import load_diabetes
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_diabetes(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=42
)
pipeline = make_pipeline(StandardScaler(), Ridge())
search = GridSearchCV(pipeline, {"ridge__alpha": [0.01, 0.1, 1, 10, 100]}, cv=5)
search.fit(X_train, y_train)
print("best alpha:", search.best_params_["ridge__alpha"])
print("test MAE:", mean_absolute_error(y_test, search.predict(X_test)))""",
        "evaluate": [
            "Select α inside cross-validation and evaluate the chosen pipeline once on held-out data.",
            "Compare coefficient magnitudes and test error against unregularized linear regression.",
        ],
        "pitfalls": [
            "Scaling outside the cross-validation pipeline leaks information.",
            "Ridge shrinks coefficients but normally does not set them exactly to zero.",
            "Regularization cannot repair severe nonlinearity or omitted variables.",
        ],
    },
    "Gaussian Mixture Model": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.mixture.GaussianMixture.html",
        "why": "GaussianMixture implements expectation-maximization, covariance choices, soft memberships, and information criteria.",
        "code": """from sklearn.datasets import make_blobs
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler

X, _ = make_blobs(
    n_samples=700, centers=3, cluster_std=[0.7, 1.2, 0.9], random_state=7
)
X = StandardScaler().fit_transform(X)
candidates = [
    GaussianMixture(k, covariance_type="full", n_init=5, random_state=42).fit(X)
    for k in range(1, 7)
]
model = min(candidates, key=lambda candidate: candidate.bic(X))
membership = model.predict_proba(X)
print("selected components:", model.n_components)
print("first soft membership:", membership[0])
print("converged:", model.converged_)""",
        "evaluate": [
            "Compare BIC or AIC across component counts and covariance structures.",
            "Inspect convergence, component weights, and uncertain soft memberships.",
        ],
        "pitfalls": [
            "Likelihood can settle in a local optimum; use multiple initializations.",
            "Too many components may collapse around a few observations.",
            "Gaussian components do not always correspond to meaningful real-world groups.",
        ],
    },
    "Isolation Forest": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html",
        "why": "IsolationForest scales random isolation trees to multivariate anomaly screening and provides continuous decision scores.",
        "code": """import numpy as np
from sklearn.ensemble import IsolationForest

rng = np.random.default_rng(7)
normal = rng.normal(0, 1, (500, 3))
unusual = rng.normal(6, 0.4, (12, 3))
X = np.vstack([normal, unusual])

model = IsolationForest(
    n_estimators=300, contamination=0.025, random_state=42
)
label = model.fit_predict(X)  # -1 means anomaly
score = model.decision_function(X)  # lower is more anomalous
print("detected anomalies:", np.sum(label == -1))
print("lowest scores:", np.sort(score)[:5])""",
        "evaluate": [
            "Use labeled anomalies when available to measure precision and recall at the operating threshold.",
            "Without labels, inspect the lowest-scoring cases and monitor score drift over time.",
        ],
        "pitfalls": [
            "The contamination setting directly influences the decision threshold.",
            "Train primarily on representative normal behavior.",
            "Anomaly scores can shift when the data distribution changes.",
        ],
    },
    "Autoencoder": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/tutorials/beginner/basics/buildmodel_tutorial.html",
        "why": "PyTorch makes the encoder, bottleneck, decoder, reconstruction loss, and gradient updates explicit.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
X = torch.randn(1000, 12)
model = nn.Sequential(
    nn.Linear(12, 6), nn.ReLU(),
    nn.Linear(6, 2),
    nn.Linear(2, 6), nn.ReLU(),
    nn.Linear(6, 12),
)
optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
loss_fn = nn.MSELoss()

for _ in range(500):
    optimizer.zero_grad()
    reconstruction = model(X)
    loss = loss_fn(reconstruction, X)
    loss.backward()
    optimizer.step()

print("reconstruction MSE:", loss.item())""",
        "evaluate": [
            "Measure reconstruction error on held-out examples, not only the training set.",
            "Visualize or probe the latent code to determine whether it preserves useful structure.",
        ],
        "pitfalls": [
            "An overpowered decoder can reconstruct well without learning a useful bottleneck.",
            "Input scaling must match the output activation and loss.",
            "Low reconstruction error does not guarantee semantically meaningful features.",
        ],
    },
    "Q-Learning": {
        "library": "Gymnasium and NumPy",
        "install": "python -m pip install numpy gymnasium",
        "reference": "https://gymnasium.farama.org/environments/toy_text/frozen_lake/",
        "why": "Gymnasium supplies a standard environment API while NumPy holds the tabular action-value function.",
        "code": """import gymnasium as gym
import numpy as np

env = gym.make("FrozenLake-v1", is_slippery=False)
Q = np.zeros((env.observation_space.n, env.action_space.n))
rng = np.random.default_rng(7)
alpha, gamma = 0.2, 0.95

for episode in range(5000):
    state, _ = env.reset(seed=episode)
    terminated = truncated = False
    epsilon = max(0.02, 1 - episode / 3500)
    while not (terminated or truncated):
        action = rng.integers(4) if rng.random() < epsilon else Q[state].argmax()
        nxt, reward, terminated, truncated, _ = env.step(action)
        target = reward + gamma * Q[nxt].max() * (not terminated)
        Q[state, action] += alpha * (target - Q[state, action])
        state = nxt

print("greedy policy:", Q.argmax(axis=1).reshape(4, 4))
env.close()""",
        "evaluate": [
            "Evaluate the greedy policy over many episodes without exploration and report mean return plus success rate.",
            "Plot episodic return and Q-value change to verify that learning has stabilized.",
        ],
        "pitfalls": [
            "Do not bootstrap from terminal states.",
            "Insufficient exploration can lock the agent into a poor policy.",
            "A table becomes impractical when states or actions are continuous.",
        ],
    },
    "Backpropagation": {
        "library": "PyTorch autograd",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html",
        "why": "PyTorch autograd records tensor operations and applies the chain rule to populate every parameter gradient.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
X = torch.randn(64, 4)
y = torch.randn(64, 1)
model = nn.Sequential(nn.Linear(4, 8), nn.Tanh(), nn.Linear(8, 1))
optimizer = torch.optim.SGD(model.parameters(), lr=0.05)

optimizer.zero_grad()
prediction = model(X)
loss = nn.functional.mse_loss(prediction, y)
loss.backward()
for name, parameter in model.named_parameters():
    print(name, "gradient norm:", parameter.grad.norm().item())
optimizer.step()
print("loss before update:", loss.item())""",
        "evaluate": [
            "Track gradient norms by layer to detect vanishing, exploding, or disconnected gradients.",
            "Use a numerical gradient check for custom operations on small test inputs.",
        ],
        "pitfalls": [
            "Forgetting optimizer.zero_grad accumulates gradients across steps.",
            "In-place operations can invalidate values needed for backward computation.",
            "Calling detach or converting tensors to NumPy breaks the computation graph.",
        ],
    },
    "t-SNE": {
        "library": "scikit-learn",
        "install": "python -m pip install scikit-learn",
        "reference": "https://scikit-learn.org/stable/modules/generated/sklearn.manifold.TSNE.html",
        "why": "TSNE provides a tested optimizer, initialization choices, perplexity control, and reproducible random seeds.",
        "code": """from sklearn.datasets import load_digits
from sklearn.manifold import TSNE, trustworthiness
from sklearn.preprocessing import StandardScaler

X, labels = load_digits(return_X_y=True)
X = StandardScaler().fit_transform(X[:1000])
labels = labels[:1000]
embedding = TSNE(
    n_components=2, perplexity=30, init="pca",
    learning_rate="auto", random_state=42,
).fit_transform(X)
print("embedding shape:", embedding.shape)
print("trustworthiness:", trustworthiness(X, embedding, n_neighbors=10))
print("label sample:", labels[:10])""",
        "evaluate": [
            "Use trustworthiness or neighborhood-overlap measures instead of judging only by visual appeal.",
            "Repeat with several seeds and perplexities; stable local neighborhoods deserve more confidence.",
        ],
        "pitfalls": [
            "Distances between far-apart clusters are not globally meaningful.",
            "Cluster size in the map does not represent population size or variance.",
            "Always scale features and limit interpretation to exploratory visualization.",
        ],
    },
    "Byte Pair Encoding": {
        "library": "Hugging Face Tokenizers",
        "install": "python -m pip install tokenizers",
        "reference": "https://huggingface.co/docs/tokenizers/main/en/quicktour",
        "why": "Tokenizers provides a fast BPE model, configurable pre-tokenization, vocabulary training, and encoding APIs.",
        "code": """from tokenizers import Tokenizer
from tokenizers.models import BPE
from tokenizers.pre_tokenizers import Whitespace
from tokenizers.trainers import BpeTrainer

corpus = [
    "lower newer lowest",
    "tokenization creates reusable subwords",
    "new words can share learned pieces",
]
tokenizer = Tokenizer(BPE(unk_token="[UNK]"))
tokenizer.pre_tokenizer = Whitespace()
trainer = BpeTrainer(vocab_size=80, special_tokens=["[UNK]"])
tokenizer.train_from_iterator(corpus, trainer=trainer)

encoded = tokenizer.encode("lowest newer")
print(encoded.tokens)
print(encoded.ids)
print(tokenizer.decode(encoded.ids))""",
        "evaluate": [
            "Measure vocabulary size, average tokens per document, and unknown-token behavior on held-out text.",
            "Inspect segmentations for rare words, numbers, whitespace, and multiple writing systems.",
        ],
        "pitfalls": [
            "Pre-tokenization choices change which adjacent pairs can merge.",
            "A vocabulary trained on one domain can fragment another domain poorly.",
            "Special tokens must be reserved consistently before model training.",
        ],
    },
    "Token Embeddings": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.Embedding.html",
        "why": "nn.Embedding implements a trainable vocabulary lookup table with padding and sparse-gradient options.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
vocabulary_size, dimensions = 5000, 64
embedding = nn.Embedding(
    vocabulary_size, dimensions, padding_idx=0
)
token_ids = torch.tensor([
    [12, 91, 204, 0],
    [12, 18, 77, 35],
])
vectors = embedding(token_ids)
print("shape:", vectors.shape)  # batch, sequence, dimensions
loss = vectors.square().mean()
loss.backward()
print("padding vector remains zero:", embedding.weight[0].abs().sum().item())""",
        "evaluate": [
            "Check nearest neighbors or downstream validation quality rather than interpreting individual coordinates.",
            "Monitor embedding norms and frequency coverage for rare tokens.",
        ],
        "pitfalls": [
            "Token IDs must use exactly the vocabulary that trained the embedding table.",
            "Padding positions require masking in later sequence operations.",
            "Static lookup embeddings are not contextual until transformed by later layers.",
        ],
    },
    "Positional Encoding": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.Transformer.html",
        "why": "PyTorch tensor operations make the sine and cosine frequency construction efficient and reusable.",
        "code": """import math
import torch

def sinusoidal_encoding(length, dimensions):
    if dimensions % 2:
        raise ValueError("dimensions must be even")
    position = torch.arange(length).unsqueeze(1)
    frequency = torch.exp(
        torch.arange(0, dimensions, 2) * (-math.log(10000.0) / dimensions)
    )
    encoding = torch.zeros(length, dimensions)
    encoding[:, 0::2] = torch.sin(position * frequency)
    encoding[:, 1::2] = torch.cos(position * frequency)
    return encoding

token_vectors = torch.randn(2, 12, 64)
position = sinusoidal_encoding(12, 64)
positioned = token_vectors + position.unsqueeze(0)
print(positioned.shape)""",
        "evaluate": [
            "Verify output shape, finite values, and distinct encodings across positions.",
            "Test sequence lengths beyond those used during training when extrapolation matters.",
        ],
        "pitfalls": [
            "The positional tensor must match the embedding dimension, device, and dtype.",
            "Odd dimensions need an explicit convention or validation error.",
            "Padding tokens still require an attention mask after position information is added.",
        ],
    },
    "Scaled Dot-Product Attention": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html",
        "why": "scaled_dot_product_attention uses optimized kernels when available while preserving the standard Q, K, V interface.",
        "code": """import torch
from torch.nn import functional as F

torch.manual_seed(7)
batch, heads, tokens, head_dim = 2, 4, 10, 32
Q = torch.randn(batch, heads, tokens, head_dim)
K = torch.randn(batch, heads, tokens, head_dim)
V = torch.randn(batch, heads, tokens, head_dim)

output = F.scaled_dot_product_attention(
    Q, K, V, dropout_p=0.0, is_causal=False
)
print("attention output:", output.shape)
assert output.shape == Q.shape""",
        "evaluate": [
            "Check tensor shapes and compare a small case against a manual softmax implementation.",
            "Profile memory and latency with representative sequence lengths and dtypes.",
        ],
        "pitfalls": [
            "Q, K, and V dimensions and head layouts must agree.",
            "Set dropout_p to zero explicitly during evaluation.",
            "Mask semantics differ between boolean and additive masks.",
        ],
    },
    "Causal Self-Attention": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html",
        "why": "The is_causal option applies the autoregressive mask inside PyTorch’s optimized attention implementation.",
        "code": """import torch
from torch.nn import functional as F

torch.manual_seed(7)
batch, heads, tokens, head_dim = 1, 4, 8, 32
Q = torch.randn(batch, heads, tokens, head_dim)
K = torch.randn(batch, heads, tokens, head_dim)
V = torch.randn(batch, heads, tokens, head_dim)

causal_output = F.scaled_dot_product_attention(
    Q, K, V, dropout_p=0.0, is_causal=True
)
print(causal_output.shape)

# Changing a future value must not change earlier outputs.
changed = V.clone()
changed[:, :, -1] += 100
check = F.scaled_dot_product_attention(Q, K, changed, dropout_p=0.0, is_causal=True)
print(torch.allclose(causal_output[:, :, :-1], check[:, :, :-1], atol=1e-5))""",
        "evaluate": [
            "Use a leakage test: perturb future values and verify that earlier outputs remain unchanged.",
            "Check masked attention behavior on sequences of different valid lengths.",
        ],
        "pitfalls": [
            "An inverted mask silently exposes future tokens.",
            "Padding and causal masks solve different problems and may both be required.",
            "Training-time dropout must be disabled during deterministic evaluation.",
        ],
    },
    "Multi-Head Attention": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.MultiheadAttention.html",
        "why": "nn.MultiheadAttention owns the Q/K/V projections, head splitting, output projection, masks, and optional attention weights.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
attention = nn.MultiheadAttention(
    embed_dim=128, num_heads=8, dropout=0.1, batch_first=True
)
tokens = torch.randn(3, 20, 128)
padding_mask = torch.zeros(3, 20, dtype=torch.bool)
padding_mask[0, -3:] = True

output, weights = attention(
    tokens, tokens, tokens,
    key_padding_mask=padding_mask,
    need_weights=True,
)
print("output:", output.shape)
print("averaged attention weights:", weights.shape)""",
        "evaluate": [
            "Validate shapes, padding behavior, and gradients before integrating the layer into a larger model.",
            "Profile multiple head counts because smaller per-head dimensions can change quality and throughput.",
        ],
        "pitfalls": [
            "embed_dim must be divisible by num_heads.",
            "Sequence-first and batch-first layouts are easy to confuse.",
            "Averaged attention weights hide differences between individual heads.",
        ],
    },
    "Transformer Block": {
        "library": "PyTorch",
        "install": "python -m pip install torch",
        "reference": "https://docs.pytorch.org/docs/stable/generated/torch.nn.TransformerEncoderLayer.html",
        "why": "TransformerEncoderLayer packages self-attention, residual paths, normalization, dropout, and the feed-forward network.",
        "code": """import torch
from torch import nn

torch.manual_seed(7)
block = nn.TransformerEncoderLayer(
    d_model=128, nhead=8, dim_feedforward=512,
    dropout=0.1, activation="gelu",
    batch_first=True, norm_first=True,
)
tokens = torch.randn(4, 32, 128)
padding_mask = torch.zeros(4, 32, dtype=torch.bool)
padding_mask[0, -5:] = True
output = block(tokens, src_key_padding_mask=padding_mask)
print(output.shape)
output.mean().backward()
print("parameters with gradients:", sum(p.grad is not None for p in block.parameters()))""",
        "evaluate": [
            "Monitor training and validation loss, gradient norms, throughput, and peak memory.",
            "Test masking with padded batches and verify finite outputs under mixed precision.",
        ],
        "pitfalls": [
            "Pre-norm and post-norm blocks behave differently in deep networks.",
            "Incorrect padding masks let padded tokens influence real tokens.",
            "Feed-forward width often dominates parameter count and memory.",
        ],
    },
    "KV Cache": {
        "library": "Hugging Face Transformers",
        "install": "python -m pip install torch transformers",
        "reference": "https://huggingface.co/docs/transformers/main/en/cache_explanation",
        "why": "Transformers exposes past_key_values so autoregressive decoding can reuse attention keys and values from earlier tokens.",
        "code": """import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_name = "distilbert/distilgpt2"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForCausalLM.from_pretrained(model_name).eval()
inputs = tokenizer("Algorithms become clear when", return_tensors="pt")

with torch.no_grad():
    first = model(**inputs, use_cache=True)
    next_id = first.logits[:, -1].argmax(dim=-1, keepdim=True)
    second = model(
        input_ids=next_id,
        past_key_values=first.past_key_values,
        use_cache=True,
    )
print("cached layers:", len(first.past_key_values))
print("next-step logits:", second.logits.shape)""",
        "evaluate": [
            "Compare cached and uncached next-token logits for numerical agreement.",
            "Measure per-token latency and cache memory as sequence length grows.",
        ],
        "pitfalls": [
            "The cache is for inference; reusing detached history is generally inappropriate for full-sequence training.",
            "Attention masks and position IDs must account for cached length.",
            "Cache memory grows linearly with generated sequence length and layer count.",
        ],
    },
    "Next-Token Sampling": {
        "library": "Hugging Face Transformers",
        "install": "python -m pip install torch transformers",
        "reference": "https://huggingface.co/docs/transformers/main/en/main_classes/text_generation",
        "why": "The generate API combines temperature, top-p filtering, stopping rules, random seeds, and model-specific token handling.",
        "code": """import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_name = "distilbert/distilgpt2"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForCausalLM.from_pretrained(model_name).eval()
inputs = tokenizer("A useful algorithm visualization", return_tensors="pt")
torch.manual_seed(7)

with torch.no_grad():
    output = model.generate(
        **inputs, max_new_tokens=35, do_sample=True,
        temperature=0.8, top_p=0.92,
        pad_token_id=tokenizer.eos_token_id,
    )
print(tokenizer.decode(output[0], skip_special_tokens=True))""",
        "evaluate": [
            "Generate multiple samples and review relevance, repetition, factuality, and diversity.",
            "Record the seed and decoding parameters so qualitative comparisons are reproducible.",
        ],
        "pitfalls": [
            "Temperature requires sampling; it has no effect on greedy decoding.",
            "Very high temperature can amplify low-quality tokens.",
            "Decoding changes style and diversity but cannot fix model knowledge or bias.",
        ],
    },
    "Beam Search": {
        "library": "Hugging Face Transformers",
        "install": "python -m pip install torch transformers",
        "reference": "https://huggingface.co/docs/transformers/main/en/generation_strategies",
        "why": "The generate API manages beam expansion, cumulative scores, length penalties, stopping, and returned alternatives.",
        "code": """import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_name = "distilbert/distilgpt2"
tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForCausalLM.from_pretrained(model_name).eval()
inputs = tokenizer("Machine learning helps us", return_tensors="pt")

with torch.no_grad():
    output = model.generate(
        **inputs, max_new_tokens=30,
        num_beams=4, num_return_sequences=2,
        no_repeat_ngram_size=3, early_stopping=True,
        pad_token_id=tokenizer.eos_token_id,
    )
for sequence in output:
    print(tokenizer.decode(sequence, skip_special_tokens=True))""",
        "evaluate": [
            "Compare beam widths using task metrics, human review, latency, and repetition rate.",
            "Inspect several returned sequences instead of assuming the highest likelihood is always best.",
        ],
        "pitfalls": [
            "Larger beams increase compute and can favor generic or repetitive text.",
            "Length penalty materially changes which sequence wins.",
            "Beam search is deterministic search, not a guarantee of factual or optimal output.",
        ],
    },
}


SORTING_FUNCTIONS = {
    "Bubble Sort": "bubble_sort",
    "Selection Sort": "selection_sort",
    "Insertion Sort": "insertion_sort",
    "Merge Sort": "merge_sort",
    "Quick Sort": "quick_sort",
    "Heap Sort": "heap_sort",
    "Shell Sort": "shell_sort",
    "Counting Sort": "counting_sort",
    "Radix Sort": "radix_sort",
    "Bucket Sort": "bucket_sort",
}

SORTING_NOTES = {
    "Bubble Sort": (
        "Watch the early-exit optimization on already sorted input.",
        "Repeated adjacent swaps make it unsuitable for large production inputs.",
    ),
    "Selection Sort": (
        "Count writes as well as comparisons when storage writes are expensive.",
        "Its comparison count stays quadratic even when the input is sorted.",
    ),
    "Insertion Sort": (
        "Benchmark ordered, nearly ordered, and reversed inputs separately.",
        "It is effective for small partitions but degrades quadratically on disorder.",
    ),
    "Merge Sort": (
        "Verify stability with equal keys carrying different original positions.",
        "Account for temporary merge storage when memory is constrained.",
    ),
    "Quick Sort": (
        "Test randomized and adversarial orderings to expose pivot sensitivity.",
        "Poor pivot choices can create quadratic time and linear recursion depth.",
    ),
    "Heap Sort": (
        "Track the heap invariant after every extraction.",
        "It is in-place but generally not stable and may have weaker cache locality.",
    ),
    "Shell Sort": (
        "Compare several gap sequences on the same input distributions.",
        "Performance guarantees depend on the selected gaps.",
    ),
    "Counting Sort": (
        "Measure the key range k as well as the number of values n.",
        "A sparse or enormous key range wastes memory.",
    ),
    "Radix Sort": (
        "Verify that every digit pass is stable.",
        "Signed values and variable-width keys need an explicit representation strategy.",
    ),
    "Bucket Sort": (
        "Inspect bucket occupancy to test the uniform-distribution assumption.",
        "One overloaded bucket can reduce performance to quadratic time.",
    ),
}

for algorithm_name, function_name in SORTING_FUNCTIONS.items():
    diagnostic, warning = SORTING_NOTES[algorithm_name]
    PRACTICAL_TUTORIALS[algorithm_name] = {
        "library": "Python standard library",
        "install": "python --version",
        "reference": "https://docs.python.org/3/howto/sorting.html",
        "why": (
            "Use the educational implementation above to study this algorithm, then compare it "
            "with Python’s production-grade stable sorted() baseline."
        ),
        "code": f"""from random import Random
from timeit import timeit

rng = Random(7)
values = [rng.randrange(10_000) for _ in range(250)]
expected = sorted(values)
result = {function_name}(values)
assert result == expected
assert values != expected  # the educational function leaves its input unchanged

elapsed = timeit(lambda: {function_name}(values), number=100)
baseline = timeit(lambda: sorted(values), number=100)
print("educational implementation:", elapsed)
print("Python sorted baseline:", baseline)""",
        "evaluate": [
            diagnostic,
            "Validate empty, one-item, duplicate-heavy, ordered, reversed, and random inputs against sorted().",
        ],
        "pitfalls": [
            warning,
            "Microbenchmarks require repeated runs and representative input distributions.",
            "Prefer sorted() or list.sort() in production unless this specific algorithm is a deliberate requirement.",
        ],
    }

