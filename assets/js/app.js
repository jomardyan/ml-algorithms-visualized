const canvas = document.getElementById('visualCanvas');
const ctx = canvas.getContext('2d');
const codeDialog = document.getElementById('codeDialog');
const codeDialogTitle = document.getElementById('codeDialogTitle');
const codeDialogBody = document.getElementById('codeDialogBody');
const codeDialogCopy = document.getElementById('codeDialogCopy');

const THEME_STORAGE_KEY = 'algorithms-visualized-theme';
const CANVAS_PALETTES = {
  dark: {
    bg:'#081625', glow:'#0c2133', grid:'rgba(159,176,197,.08)', text:'#eff6ff',
    muted:'#9fb0c5', teal:'#62d6c5', blue:'#7aa2ff', warm:'#ffbf69',
    red:'#ff7b8b', line:'#38536f', purple:'#bd8cff',
    stageBg:'rgba(6,16,24,.82)', stageStroke:'rgba(110,231,210,.24)',
    stageRail:'rgba(159,176,197,.16)', pointStroke:'rgba(239,246,255,.28)',
    tokenBg:'rgba(18,36,58,.92)'
  },
  light: {
    bg:'#eef4f8', glow:'#ffffff', grid:'rgba(45,74,98,.09)', text:'#132536',
    muted:'#5c7084', teal:'#087e70', blue:'#3f69c7', warm:'#a95708',
    red:'#c73e54', line:'#a8b9c7', purple:'#754db3',
    stageBg:'rgba(255,255,255,.88)', stageStroke:'rgba(8,126,112,.3)',
    stageRail:'rgba(43,69,91,.15)', pointStroke:'rgba(19,37,54,.24)',
    tokenBg:'rgba(255,255,255,.9)'
  }
};
const palette = {...CANVAS_PALETTES[document.documentElement.dataset.theme] || CANVAS_PALETTES.dark};

const LINKAGE_NAMES = ['single', 'complete', 'average'];
const CONTROL_LABELS = {
  eps: 'Epsilon (ε)', minPts: 'Min points', alpha: 'Regularization (α)',
  components: 'Mixture components', contamination: 'Anomaly sensitivity',
  bottleneck: 'Bottleneck width', episodes: 'Training episodes', items: 'Array size',
  mergeSteps: 'Merge steps', dimensions: 'Vector dimensions', position: 'Token position',
  focusToken: 'Focus token', heads: 'Attention heads', layers: 'Transformer layers',
  temperature: 'Temperature', beamWidth: 'Beam width', epochs: 'Training epochs',
  perplexity: 'Perplexity', iterations: 'Optimization steps', sequenceLength: 'Sequence length'
};

const algorithms = [
  {name:'Linear Regression', short:'Linear', category:'Supervised learning', summary:'Fits a straight line that minimizes squared prediction errors.', input:'Numeric features and a continuous target.', process:'Estimate slope and intercept by reducing residual error.', output:'A continuous value on the fitted line.', formula:'ŷ = β₀ + β₁x', use:'Prices, revenue, demand, and trend estimation.', controls:[['noise',0,45,18],['slope',-2,3,1.2]], draw:drawLinear, python:'import numpy as np\n\n# synthetic data: y is roughly 1.2 * x, plus random noise\nrng = np.random.default_rng(0)\nX = rng.uniform(0, 10, 100)\ny = 1.2 * X + rng.normal(0, 2, 100)\n\n# gradient descent on the squared-error loss: MSE = mean((y - (w*X+b))^2)\nw, b = 0.0, 0.0\nlr = 0.01\nfor _ in range(1000):\n    y_pred = w * X + b\n    dw = -2 * np.mean(X * (y - y_pred))  # d(MSE)/dw\n    db = -2 * np.mean(y - y_pred)        # d(MSE)/db\n    w -= lr * dw  # step downhill along the gradient\n    b -= lr * db\n\nprint(f"slope={w:.2f} intercept={b:.2f}")'},
  {name:'Logistic Regression', short:'Logistic', category:'Supervised learning', summary:'Maps a weighted feature score to a class probability.', input:'Numeric features and binary labels.', process:'Fit weights that maximize class likelihood.', output:'A probability and a threshold-based class.', formula:'p = 1 / (1 + e⁻ᶻ)', use:'Default risk, churn, fraud, and conversion.', controls:[['threshold',20,80,50],['steepness',1,12,6]], draw:drawLogistic, python:'import numpy as np\n\n# two features per sample; label is 1 when the features sum to a positive value\nrng = np.random.default_rng(0)\nX = rng.normal(0, 1, (200, 2))\ny = (X[:, 0] + X[:, 1] > 0).astype(float)\n\n# gradient descent on the cross-entropy loss using the sigmoid function\nw = np.zeros(2)\nb = 0.0\nlr = 0.1\nfor _ in range(500):\n    z = X @ w + b\n    p = 1 / (1 + np.exp(-z))            # sigmoid: squashes the score into a 0-1 probability\n    w -= lr * (X.T @ (p - y) / len(y))  # gradient of cross-entropy with respect to weights\n    b -= lr * np.mean(p - y)\n\npredictions = (1 / (1 + np.exp(-(X @ w + b))) > 0.5).astype(int)  # threshold at 0.5'},
  {name:'Decision Tree', short:'Tree', category:'Supervised learning', summary:'Splits the feature space into rule-based regions.', input:'Features and labels or target values.', process:'Choose splits that reduce impurity or error.', output:'A leaf prediction reached through rules.', formula:'best split = max information gain', use:'Explainable classification and regression.', controls:[['depth',1,4,3]], draw:drawTree, python:'import numpy as np\n\ndef gini(y):\n    # gini impurity: 0 when a node is pure (all one class), higher when mixed\n    p = np.bincount(y) / len(y)\n    return 1 - np.sum(p ** 2)\n\ndef best_split(X, y):\n    # try every feature/threshold pair and keep the one that reduces impurity the most\n    best = {"gain": -1}\n    parent = gini(y)\n    for feature in range(X.shape[1]):\n        for threshold in np.unique(X[:, feature]):\n            left = y[X[:, feature] <= threshold]\n            right = y[X[:, feature] > threshold]\n            if len(left) == 0 or len(right) == 0:\n                continue\n            weighted = (len(left) * gini(left) + len(right) * gini(right)) / len(y)\n            if parent - weighted > best["gain"]:\n                best = {"gain": parent - weighted, "feature": feature, "threshold": threshold}\n    return best\n\ndef build_tree(X, y, depth=3):\n    # recursively split until max depth is reached or a node is already pure\n    if depth == 0 or len(np.unique(y)) == 1:\n        return {"leaf": np.bincount(y).argmax()}  # majority class becomes the leaf prediction\n    split = best_split(X, y)\n    if split["gain"] <= 0:\n        return {"leaf": np.bincount(y).argmax()}\n    mask = X[:, split["feature"]] <= split["threshold"]\n    return {"feature": split["feature"], "threshold": split["threshold"],\n            "left": build_tree(X[mask], y[mask], depth - 1),\n            "right": build_tree(X[~mask], y[~mask], depth - 1)}\n\nrng = np.random.default_rng(0)\nX = rng.normal(0, 1, (200, 4))\ny = (X[:, 0] + X[:, 1] > 0).astype(int)\ntree = build_tree(X, y, depth=3)'},
  {name:'Random Forest', short:'Forest', category:'Ensemble learning', summary:'Combines diverse decision trees trained on sampled data.', input:'Features and labels or target values.', process:'Bootstrap data, randomize features, and train many trees.', output:'A majority vote or average prediction.', formula:'prediction = aggregate(tree₁ … treeₙ)', use:'Robust structured-data prediction.', controls:[['trees',3,15,9]], draw:drawForest, python:'import numpy as np\n\ndef stump(X, y):\n    # a "stump" is a decision tree of depth 1: a single split with two leaves\n    best = {"score": -1}\n    for feature in range(X.shape[1]):\n        for threshold in np.unique(X[:, feature]):\n            left = y[X[:, feature] <= threshold]\n            right = y[X[:, feature] > threshold]\n            if len(left) == 0 or len(right) == 0:\n                continue\n            score = abs(left.mean() - right.mean())  # how well this split separates the classes\n            if score > best["score"]:\n                best = {"score": score, "feature": feature, "threshold": threshold,\n                        "left_label": round(left.mean()), "right_label": round(right.mean())}\n    return best\n\nrng = np.random.default_rng(0)\nn_samples, n_trees = 200, 9\nX = rng.normal(0, 1, (n_samples, 4))\ny = (X[:, 0] + X[:, 1] > 0).astype(int)\n\ntrees = []\nfor _ in range(n_trees):\n    idx = rng.integers(0, n_samples, n_samples)  # bootstrap: sample rows with replacement\n    trees.append(stump(X[idx], y[idx]))           # each tree trains on a slightly different sample\n\ndef predict(x):\n    # combine every tree in the forest with a majority vote\n    votes = [t["left_label"] if x[t["feature"]] <= t["threshold"] else t["right_label"] for t in trees]\n    return round(np.mean(votes))'},
  {name:'K-Nearest Neighbors', short:'KNN', category:'Supervised learning', summary:'Predicts from the labels or values of nearby observations.', input:'Stored examples and a new query point.', process:'Measure distance and select the k closest examples.', output:'A local majority class or average value.', formula:'ŷ = vote or mean of Nₖ(x)', use:'Simple classification, recommendation, similarity search.', controls:[['neighbors',1,9,5]], draw:drawKNN, python:'import numpy as np\n\n# labeled training points plus one new query point to classify\nrng = np.random.default_rng(0)\nX_train = rng.normal(0, 1, (200, 2))\ny_train = (X_train[:, 0] + X_train[:, 1] > 0).astype(int)\nquery = np.array([0.5, 0.2])\n\n# find the k closest training points and let them vote on the label\nk = 5\ndistances = np.linalg.norm(X_train - query, axis=1)\nnearest = np.argsort(distances)[:k]\nprediction = np.bincount(y_train[nearest]).argmax()'},
  {name:'Support Vector Machine', short:'SVM', category:'Supervised learning', summary:'Finds a separating boundary with the widest possible margin.', input:'Features and class labels.', process:'Use support vectors to maximize the margin.', output:'A class based on the side of the boundary.', formula:'maximize margin = 2 / ||w||', use:'Text, image, and medium-sized classification.', controls:[['margin',30,100,62]], draw:drawSVM, python:'import numpy as np\n\n# roughly linearly separable data with labels -1 / +1\nrng = np.random.default_rng(0)\nX = rng.normal(0, 1, (200, 2))\ny = np.where(X[:, 0] + X[:, 1] > 0, 1, -1)\n\n# soft-margin linear SVM trained with subgradient descent on the hinge loss:\n# loss = 0.5 * ||w||^2 + C * sum(max(0, 1 - y * (w.x + b)))\nw = np.zeros(2)\nb = 0.0\nlr, C = 0.01, 1.0\nfor _ in range(1000):\n    margins = y * (X @ w + b)\n    violated = margins < 1  # points inside the margin or on the wrong side\n    w -= lr * (w - C * X[violated].T @ y[violated])\n    b -= lr * (-C * np.sum(y[violated]))\n\nprint("margin width:", 2 / np.linalg.norm(w))'},
  {name:'K-Means Clustering', short:'K-Means', category:'Unsupervised learning', summary:'Partitions observations around movable cluster centroids.', input:'Unlabelled numeric observations.', process:'Assign points to centroids, then recompute centroid positions.', output:'A cluster label for each observation.', formula:'min Σ ||xᵢ - μcᵢ||²', use:'Segmentation, compression, and pattern discovery.', controls:[['clusters',2,5,3],['iteration',0,8,5]], draw:drawKMeans, python:'import numpy as np\n\n# three loosely separated blobs of points\nrng = np.random.default_rng(0)\nX = np.vstack([rng.normal(c, 0.6, (50, 2)) for c in [(-2, -2), (2, 2), (2, -2)]])\n\n# classic k-means loop: alternate between assigning points to the nearest\n# centroid and moving each centroid to the mean of its assigned points\nk = 3\ncenters = X[rng.choice(len(X), k, replace=False)]  # start from k random data points\nfor _ in range(10):\n    distances = np.linalg.norm(X[:, None] - centers, axis=2)\n    labels = distances.argmin(axis=1)                                    # assignment step\n    centers = np.array([X[labels == c].mean(axis=0) for c in range(k)])  # update step'},
  {name:'Principal Component Analysis', short:'PCA', category:'Unsupervised learning', summary:'Rotates data onto directions that preserve the most variance.', input:'Correlated numeric features.', process:'Find covariance eigenvectors ordered by explained variance.', output:'Lower-dimensional principal-component coordinates.', formula:'Z = XW', use:'Visualization, compression, and noise reduction.', controls:[['projection',0,100,70]], draw:drawPCA, python:'import numpy as np\n\nrng = np.random.default_rng(0)\nX = rng.normal(0, 1, (200, 5))\nX_centered = X - X.mean(axis=0)  # PCA requires zero-mean data\n\n# eigenvectors of the covariance matrix point along directions of maximum variance\ncov = np.cov(X_centered, rowvar=False)\neigvals, eigvecs = np.linalg.eigh(cov)\norder = np.argsort(eigvals)[::-1]   # sort directions by variance explained, descending\ncomponents = eigvecs[:, order[:2]]  # keep the top 2 directions\n\nprojected = X_centered @ components  # coordinates of each point in the new, smaller space\nexplained_variance = eigvals[order[:2]] / eigvals.sum()'},
  {name:'Gradient Boosting', short:'Boosting', category:'Ensemble learning', summary:'Adds weak models sequentially to correct earlier residual errors.', input:'Features and labels or continuous targets.', process:'Fit each new learner to current residuals.', output:'A weighted sum of sequential learners.', formula:'Fₘ(x) = Fₘ₋₁(x) + ηhₘ(x)', use:'High-performance structured-data modeling.', controls:[['rounds',1,8,5],['learningRate',10,100,45]], draw:drawBoosting, python:'import numpy as np\n\ndef fit_stump(X, residual):\n    # fit a single split that best predicts the current residual (the error so far)\n    best = {"loss": np.inf}\n    for threshold in np.unique(X):\n        left, right = residual[X <= threshold], residual[X > threshold]\n        if len(left) == 0 or len(right) == 0:\n            continue\n        loss = np.sum((left - left.mean()) ** 2) + np.sum((right - right.mean()) ** 2)\n        if loss < best["loss"]:\n            best = {"loss": loss, "threshold": threshold, "left": left.mean(), "right": right.mean()}\n    return best\n\nrng = np.random.default_rng(0)\nX = rng.uniform(-3, 3, 100)\ny = np.sin(X) + rng.normal(0, 0.2, 100)\n\n# start from the mean, then repeatedly fit a weak learner to the remaining\n# error and nudge the prediction toward it, scaled by the learning rate\nlearning_rate, rounds = 0.3, 5\nprediction = np.full_like(y, y.mean())\nfor _ in range(rounds):\n    residual = y - prediction          # error not yet explained by the model\n    stump = fit_stump(X, residual)     # weak learner fit to that residual\n    update = np.where(X <= stump["threshold"], stump["left"], stump["right"])\n    prediction += learning_rate * update'},
  {name:'Neural Networks', short:'Neural Net', category:'Supervised or unsupervised learning', summary:'Learns layered nonlinear transformations through connected units.', input:'Feature vectors, images, sequences, or embeddings.', process:'Forward-propagate activations and backpropagate errors.', output:'Probabilities, values, embeddings, or generated signals.', formula:'aˡ = σ(Wˡaˡ⁻¹ + bˡ)', use:'Vision, language, speech, and complex nonlinear tasks.', controls:[['inputA',0,100,70],['inputB',0,100,35]], draw:drawNeural, python:'import numpy as np\n\ndef sigmoid(z):\n    return 1 / (1 + np.exp(-z))\n\n# XOR-style pattern: the label is 1 only when both features share the same sign\nrng = np.random.default_rng(0)\nX = rng.normal(0, 1, (200, 2))\ny = (X[:, 0] * X[:, 1] > 0).astype(float).reshape(-1, 1)\n\n# one hidden layer of 4 units, trained with plain backpropagation\nW1 = rng.normal(0, 1, (2, 4))\nb1 = np.zeros(4)\nW2 = rng.normal(0, 1, (4, 1))\nb2 = np.zeros(1)\nlr = 0.1\n\nfor _ in range(2000):\n    hidden = sigmoid(X @ W1 + b1)       # forward pass: input layer to hidden layer\n    output = sigmoid(hidden @ W2 + b2)  # forward pass: hidden layer to output\n\n    d_output = (output - y) * output * (1 - output)      # error term at the output layer\n    d_hidden = (d_output @ W2.T) * hidden * (1 - hidden)  # error term propagated back to the hidden layer\n\n    W2 -= lr * hidden.T @ d_output / len(y)  # update weights and biases using their own error terms\n    b2 -= lr * d_output.mean(axis=0)\n    W1 -= lr * X.T @ d_hidden / len(y)\n    b1 -= lr * d_hidden.mean(axis=0)'},
  {name:'Naive Bayes', short:'Naive Bayes', category:'Supervised learning', summary:'Predicts class probabilities using feature independence assumption.', input:'Numeric or categorical features and class labels.', process:'Calculate posterior probability from prior and likelihood.', output:'A probability distribution over classes.', formula:'P(y|x) ∝ P(x|y)P(y)', use:'Text classification, spam filtering, and sentiment analysis.', controls:[['smooth',0,20,2]], draw:drawNaiveBayes, python:'import numpy as np\n\n# two Gaussian-distributed classes\nrng = np.random.default_rng(0)\nX = np.vstack([rng.normal(-1, 1, (100, 2)), rng.normal(1, 1, (100, 2))])\ny = np.array([0] * 100 + [1] * 100)\n\n# estimate the mean and variance of each class, per feature, treating features as independent (naive)\nstats = {}\nfor c in [0, 1]:\n    stats[c] = {"mean": X[y == c].mean(axis=0), "var": X[y == c].var(axis=0) + 1e-6,\n                "prior": np.mean(y == c)}\n\ndef log_likelihood(x, mean, var):\n    # log of the Gaussian probability density, summed across the independent features\n    return -0.5 * np.sum(np.log(2 * np.pi * var) + (x - mean) ** 2 / var)\n\ndef predict(x):\n    # posterior is proportional to prior times likelihood; compare in log space for stability\n    scores = {c: np.log(s["prior"]) + log_likelihood(x, s["mean"], s["var"]) for c, s in stats.items()}\n    return max(scores, key=scores.get)'},
  {name:'DBSCAN', short:'DBSCAN', category:'Unsupervised learning', summary:'Groups points that are closely packed together into dense regions.', input:'Unlabelled numeric observations.', process:'Expand clusters from core points based on density.', output:'Cluster labels including noise points.', formula:'density = pts / (ε * minPts)', use:'Anomaly detection, spatial clustering, and arbitrary-shaped clusters.', controls:[['eps',10,100,45],['minPts',2,10,5]], draw:drawDBSCAN, python:'import numpy as np\n\nrng = np.random.default_rng(0)\nX = rng.uniform(0, 10, (100, 2))\neps, min_pts = 0.8, 5\n\n# a point is a "core point" if at least min_pts other points lie within eps of it\nn = len(X)\nlabels = np.full(n, -1)  # -1 means "noise" until a core point claims it\nneighbors = [np.where(np.linalg.norm(X - X[i], axis=1) < eps)[0] for i in range(n)]\ncore = np.array([len(neighbors[i]) >= min_pts for i in range(n)])\n\ncluster_id = 0\nfor i in range(n):\n    if labels[i] != -1 or not core[i]:\n        continue  # only core points can start a new cluster\n    labels[i] = cluster_id\n    queue = list(neighbors[i])\n    while queue:  # flood-fill outward through density-connected neighbors\n        j = queue.pop()\n        if labels[j] == -1:\n            labels[j] = cluster_id\n            if core[j]:\n                queue.extend(neighbors[j])  # keep expanding only from other core points\n    cluster_id += 1\n\nnoise_points = np.sum(labels == -1)'},
  {name:'Hierarchical Clustering', short:'Hierarchical', category:'Unsupervised learning', summary:'Builds a hierarchy of clusters using distance metrics.', input:'Unlabelled numeric observations.', process:'Merge closest clusters iteratively (agglomerative).', output:'A dendrogram showing cluster hierarchy.', formula:'distance = min or max or avg linkage', use:'Taxonomy, document clustering, and multi-scale analysis.', controls:[['linkage',0,2,1]], draw:drawHierarchical, python:'import numpy as np\n\nrng = np.random.default_rng(0)\nX = rng.uniform(0, 10, (12, 2))\nlinkage = "average"  # how distance between two clusters is measured\n\ndef cluster_distance(a, b):\n    dists = [np.linalg.norm(X[i] - X[j]) for i in a for j in b]\n    if linkage == "single":\n        return min(dists)     # distance between the closest pair of points\n    if linkage == "complete":\n        return max(dists)     # distance between the farthest pair of points\n    return np.mean(dists)     # average distance across all pairs\n\n# agglomerative clustering: start with every point as its own cluster,\n# then repeatedly merge the two closest clusters until only one remains\nclusters = [[i] for i in range(len(X))]\nmerges = []\nwhile len(clusters) > 1:\n    best = (np.inf, 0, 1)\n    for i in range(len(clusters)):\n        for j in range(i + 1, len(clusters)):\n            d = cluster_distance(clusters[i], clusters[j])\n            if d < best[0]:\n                best = (d, i, j)\n    _, i, j = best\n    merges.append((clusters[i], clusters[j], best[0]))  # record this merge (builds the dendrogram)\n    clusters[i] = clusters[i] + clusters.pop(j)'}
];

// The original catalog is machine-learning focused. Higher-level groups let us
// add other algorithm families without losing the useful learning-type labels.
algorithms.forEach((algorithm) => { algorithm.group = 'ml'; });

algorithms.push(
  {
    name:'Ridge Regression', short:'Ridge', group:'ml', category:'Supervised learning',
    summary:'Fits a regression model while shrinking large coefficients to reduce overfitting.',
    input:'Numeric features, a continuous target, and a regularization strength.',
    process:'Balance squared prediction error against an L2 coefficient penalty.',
    output:'A stable continuous prediction with smaller model weights.',
    formula:'min ||y − Xβ||² + α||β||²',
    use:'Correlated features, small datasets, and more stable forecasting.',
    controls:[['alpha',0,100,35]], draw:drawRidge,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(120, 3))
y = 3 * X[:, 0] - 2 * X[:, 1] + rng.normal(0, 1, 120)

# Closed-form ridge solution. The identity term penalizes large coefficients.
alpha = 1.0
X = np.c_[np.ones(len(X)), X]
penalty = np.eye(X.shape[1])
penalty[0, 0] = 0  # do not regularize the intercept
beta = np.linalg.solve(X.T @ X + alpha * penalty, X.T @ y)
prediction = X @ beta`
  },
  {
    name:'Gaussian Mixture Model', short:'GMM', group:'ml', category:'Unsupervised learning',
    summary:'Represents data as overlapping probability clouds with soft cluster membership.',
    input:'Unlabelled numeric observations and a component count.',
    process:'Alternate between estimating memberships and updating each Gaussian.',
    output:'A probability of belonging to every component.',
    formula:'p(x) = Σₖ πₖ 𝒩(x | μₖ, Σₖ)',
    use:'Soft segmentation, density estimation, and overlapping populations.',
    controls:[['components',2,4,3]], draw:drawGMM,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = np.r_[rng.normal(-2, .7, 80), rng.normal(2, 1, 120)]
k = 2
means = np.linspace(X.min(), X.max(), k)
variances = np.ones(k)
weights = np.ones(k) / k

for _ in range(30):
    likelihood = np.column_stack([
        weights[j] * np.exp(-.5 * (X-means[j])**2 / variances[j])
        / np.sqrt(2*np.pi*variances[j]) for j in range(k)
    ])
    responsibility = likelihood / likelihood.sum(axis=1, keepdims=True)  # E-step
    mass = responsibility.sum(axis=0)
    weights = mass / len(X)                                             # M-step
    means = (responsibility * X[:, None]).sum(axis=0) / mass
    variances = (responsibility * (X[:, None]-means)**2).sum(axis=0) / mass`
  },
  {
    name:'Isolation Forest', short:'Isolation', group:'ml', category:'Unsupervised learning',
    summary:'Finds anomalies by measuring how quickly random splits isolate each observation.',
    input:'Mostly normal observations with a small number of unusual points.',
    process:'Build random partition trees and average each point’s path length.',
    output:'An anomaly score; shorter paths indicate more unusual observations.',
    formula:'score(x) = 2⁻ᴱ⁽ʰ⁽ˣ⁾⁾/ᶜ⁽ⁿ⁾',
    use:'Fraud signals, sensor faults, and rare-event screening.',
    controls:[['contamination',5,35,15]], draw:drawIsolation,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = np.r_[rng.normal(0, 1, (96, 2)), [[4.5, 4.2], [-4.2, 3.8]]]

def path_length(points, query, depth=0):
    if len(points) <= 1:
        return depth
    feature = rng.integers(points.shape[1])
    low, high = points[:, feature].min(), points[:, feature].max()
    if low == high:
        return depth
    split = rng.uniform(low, high)
    side = points[:, feature] < split
    return path_length(points[side == (query[feature] < split)], query, depth + 1)

# Anomalies tend to need fewer random splits to stand alone.
scores = np.array([np.mean([path_length(X, x) for _ in range(50)]) for x in X])
anomalies = np.argsort(scores)[:2]`
  },
  {
    name:'Autoencoder', short:'Autoencoder', group:'ml', category:'Representation learning',
    summary:'Compresses an input through a bottleneck and learns to reconstruct it.',
    input:'Unlabelled feature vectors, images, or signals.',
    process:'Encode to a compact latent code, then decode while reducing reconstruction error.',
    output:'A reconstruction and a lower-dimensional representation.',
    formula:'x̂ = decoder(encoder(x))',
    use:'Compression, denoising, anomaly detection, and feature learning.',
    controls:[['bottleneck',1,4,2]], draw:drawAutoencoder,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 8))
latent_size = 2
W_encoder = rng.normal(0, .2, (8, latent_size))
W_decoder = rng.normal(0, .2, (latent_size, 8))
lr = .03

for _ in range(1000):
    latent = X @ W_encoder
    reconstruction = latent @ W_decoder
    error = reconstruction - X
    # Backpropagate reconstruction error through the linear decoder and encoder.
    W_decoder -= lr * latent.T @ error / len(X)
    W_encoder -= lr * X.T @ (error @ W_decoder.T) / len(X)

compressed = X @ W_encoder`
  },
  {
    name:'Q-Learning', short:'Q-Learning', group:'ml', category:'Reinforcement learning',
    summary:'Learns the long-term value of actions by exploring rewards in an environment.',
    input:'States, available actions, rewards, and observed next states.',
    process:'Update action values from reward plus the best future value.',
    output:'A policy that chooses the highest-value action in each state.',
    formula:'Q ← Q + α[r + γ max Q′ − Q]',
    use:'Navigation, scheduling, games, and sequential decision-making.',
    controls:[['episodes',1,100,65]], draw:drawQLearning,
    python:`import numpy as np

size = 5
Q = np.zeros((size, size, 4))  # up, right, down, left
rng = np.random.default_rng(0)
alpha, gamma, epsilon = .2, .95, .2

for _ in range(1000):
    state = [0, 0]
    while state != [4, 4]:
        action = rng.integers(4) if rng.random() < epsilon else Q[state[0], state[1]].argmax()
        move = [(-1,0), (0,1), (1,0), (0,-1)][action]
        nxt = [np.clip(state[0]+move[0], 0, 4), np.clip(state[1]+move[1], 0, 4)]
        reward = 10 if nxt == [4, 4] else -1
        target = reward + gamma * Q[nxt[0], nxt[1]].max()
        Q[state[0], state[1], action] += alpha * (target - Q[state[0], state[1], action])
        state = nxt`
  },
  {
    name:'Backpropagation', short:'Backprop', group:'ml', category:'Neural network training',
    summary:'Computes how much every network weight contributed to an error, then updates it.',
    input:'A forward-pass prediction, its target, and the network’s intermediate activations.',
    process:'Propagate loss gradients backward through each layer with the chain rule.',
    output:'Updated weights that make the next prediction slightly more accurate.',
    formula:'∂L/∂Wˡ = (∂L/∂zˡ)(aˡ⁻¹)ᵀ',
    use:'Training neural networks for vision, language, audio, and forecasting.',
    controls:[['learningRate',1,100,25],['epochs',1,100,60]], draw:drawBackprop,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(128, 2))
y = (X[:, 0] * X[:, 1] > 0).astype(float)[:, None]
W1 = rng.normal(0, .3, (2, 4))
W2 = rng.normal(0, .3, (4, 1))
learning_rate = .25

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

for _ in range(600):
    hidden = sigmoid(X @ W1)          # forward pass
    prediction = sigmoid(hidden @ W2)
    output_gradient = (prediction - y) * prediction * (1 - prediction)
    hidden_gradient = (output_gradient @ W2.T) * hidden * (1 - hidden)
    W2 -= learning_rate * hidden.T @ output_gradient / len(X)
    W1 -= learning_rate * X.T @ hidden_gradient / len(X)`
  },
  {
    name:'t-SNE', short:'t-SNE', group:'ml', category:'Dimensionality reduction',
    summary:'Places similar high-dimensional observations near one another on a 2D map.',
    input:'High-dimensional vectors and a neighborhood-size preference.',
    process:'Match pairwise neighbor probabilities using gradient descent in two dimensions.',
    output:'A two-dimensional embedding that reveals local groups and neighborhoods.',
    formula:'min KL(P || Q) = Σᵢⱼ pᵢⱼ log(pᵢⱼ / qᵢⱼ)',
    use:'Exploring embeddings, image features, cell populations, and document clusters.',
    controls:[['perplexity',5,50,25],['iterations',100,1000,600]], draw:drawTSNE,
    python:`import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(80, 12))
distance_x = ((X[:, None] - X[None, :]) ** 2).sum(axis=2)
P = np.exp(-distance_x / (2 * distance_x[distance_x > 0].mean()))
np.fill_diagonal(P, 0)
P = (P + P.T) / (2 * P.sum())

Y = rng.normal(0, 1e-3, (len(X), 2))
for _ in range(600):
    distance_y = ((Y[:, None] - Y[None, :]) ** 2).sum(axis=2)
    affinity = 1 / (1 + distance_y)   # Student-t similarity in the map
    np.fill_diagonal(affinity, 0)
    Q = affinity / affinity.sum()
    gradient = 4 * ((P - Q) * affinity)[:, :, None] * (Y[:, None] - Y[None, :])
    Y += 50 * gradient.sum(axis=1)    # reduce KL divergence`
  }
);

const sortingDefinitions = [
  {
    name:'Bubble Sort', short:'Bubble', sortKey:'bubble', category:'Exchange sort',
    summary:'Repeatedly swaps adjacent values that are in the wrong order.',
    process:'Sweep left to right; after each pass, the largest remaining value bubbles to the end.',
    formula:'O(n²) time · O(1) space',
    use:'Teaching comparisons and handling tiny, nearly sorted lists.',
    python:`def bubble_sort(values):
    a = values[:]
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swapped = True
        if not swapped:
            break
    return a`
  },
  {
    name:'Selection Sort', short:'Selection', sortKey:'selection', category:'Selection sort',
    summary:'Selects the smallest remaining value and places it into its final position.',
    process:'Scan the unsorted suffix for its minimum, then swap it with the suffix’s first item.',
    formula:'O(n²) time · O(1) space',
    use:'Small arrays when minimizing the number of writes matters.',
    python:`def selection_sort(values):
    a = values[:]
    for start in range(len(a) - 1):
        smallest = min(range(start, len(a)), key=a.__getitem__)
        a[start], a[smallest] = a[smallest], a[start]
    return a`
  },
  {
    name:'Insertion Sort', short:'Insertion', sortKey:'insertion', category:'Insertion sort',
    summary:'Builds a sorted prefix by inserting each new value into its correct place.',
    process:'Shift larger prefix values right until the current item fits.',
    formula:'O(n²) worst · O(n) best · O(1) space',
    use:'Small or nearly sorted inputs and as a hybrid-sort base case.',
    python:`def insertion_sort(values):
    a = values[:]
    for i in range(1, len(a)):
        current, j = a[i], i - 1
        while j >= 0 and a[j] > current:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = current
    return a`
  },
  {
    name:'Merge Sort', short:'Merge', sortKey:'merge', category:'Divide and conquer',
    summary:'Recursively sorts halves, then merges them in order.',
    process:'Divide to single items and merge sorted runs from small to large.',
    formula:'O(n log n) time · O(n) space',
    use:'Stable general sorting, linked lists, and predictable performance.',
    python:`def merge_sort(values):
    if len(values) < 2:
        return values[:]
    mid = len(values) // 2
    left, right = merge_sort(values[:mid]), merge_sort(values[mid:])
    out = []
    while left and right:
        out.append((left if left[0] <= right[0] else right).pop(0))
    return out + left + right`
  },
  {
    name:'Quick Sort', short:'Quick', sortKey:'quick', category:'Divide and conquer',
    summary:'Partitions values around a pivot, then recursively sorts both sides.',
    process:'Move smaller values before the pivot and larger values after it.',
    formula:'O(n log n) average · O(log n) stack',
    use:'Fast in-memory general sorting with good cache behavior.',
    python:`def quick_sort(values):
    a = values[:]
    def partition(lo, hi):
        pivot, i = a[hi], lo
        for j in range(lo, hi):
            if a[j] <= pivot:
                a[i], a[j] = a[j], a[i]
                i += 1
        a[i], a[hi] = a[hi], a[i]
        return i
    def sort(lo, hi):
        if lo < hi:
            p = partition(lo, hi)
            sort(lo, p - 1)
            sort(p + 1, hi)
    sort(0, len(a) - 1)
    return a`
  },
  {
    name:'Heap Sort', short:'Heap', sortKey:'heap', category:'Selection sort',
    summary:'Builds a max heap and repeatedly moves its root to the sorted suffix.',
    process:'Restore the heap after each root extraction so the next maximum rises to the top.',
    formula:'O(n log n) time · O(1) space',
    use:'In-place sorting with a guaranteed n log n upper bound.',
    python:`def heap_sort(values):
    a = values[:]
    def sift(root, end):
        while 2 * root + 1 < end:
            child = 2 * root + 1
            if child + 1 < end and a[child] < a[child + 1]:
                child += 1
            if a[root] >= a[child]:
                return
            a[root], a[child] = a[child], a[root]
            root = child
    for root in range(len(a)//2 - 1, -1, -1):
        sift(root, len(a))
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift(0, end)
    return a`
  },
  {
    name:'Shell Sort', short:'Shell', sortKey:'shell', category:'Insertion sort',
    summary:'Runs insertion sort across shrinking gaps before the final adjacent pass.',
    process:'Move far-apart values first, halve the gap, and finish with gap one.',
    formula:'Gap-dependent · O(1) space',
    use:'Compact in-place sorting for medium-sized arrays.',
    python:`def shell_sort(values):
    a = values[:]
    gap = len(a) // 2
    while gap:
        for i in range(gap, len(a)):
            current, j = a[i], i
            while j >= gap and a[j - gap] > current:
                a[j] = a[j - gap]
                j -= gap
            a[j] = current
        gap //= 2
    return a`
  },
  {
    name:'Counting Sort', short:'Counting', sortKey:'counting', category:'Distribution sort',
    summary:'Counts each integer value, then emits values in numeric order.',
    process:'Build a frequency table and reconstruct the array from those counts.',
    formula:'O(n + k) time · O(k) space',
    use:'Dense integer keys with a known, reasonably small range.',
    python:`def counting_sort(values):
    if not values:
        return []
    low, high = min(values), max(values)
    counts = [0] * (high - low + 1)
    for value in values:
        counts[value - low] += 1
    return [value for value, count in enumerate(counts, low)
            for _ in range(count)]`
  },
  {
    name:'Radix Sort', short:'Radix', sortKey:'radix', category:'Distribution sort',
    summary:'Stably groups integers by one digit at a time, from least to most significant.',
    process:'Distribute by the current digit, collect in order, then advance to the next place.',
    formula:'O(d(n + b)) time · O(n + b) space',
    use:'Large collections of fixed-width non-negative integers.',
    python:`def radix_sort(values):
    a, place = values[:], 1
    while max(a, default=0) // place:
        buckets = [[] for _ in range(10)]
        for value in a:
            buckets[(value // place) % 10].append(value)
        a = [value for bucket in buckets for value in bucket]
        place *= 10
    return a`
  },
  {
    name:'Bucket Sort', short:'Bucket', sortKey:'bucket', category:'Distribution sort',
    summary:'Distributes values into ranges, sorts each bucket, and concatenates them.',
    process:'Scatter into ordered buckets, sort locally, then gather from low range to high.',
    formula:'O(n + k) average · O(n²) worst',
    use:'Uniformly distributed numeric data over a known interval.',
    python:`def bucket_sort(values, bucket_count=5):
    if not values:
        return []
    low, high = min(values), max(values)
    width = (high - low + 1) / bucket_count
    buckets = [[] for _ in range(bucket_count)]
    for value in values:
        index = min(int((value - low) / width), bucket_count - 1)
        buckets[index].append(value)
    return [value for bucket in buckets
            for value in sorted(bucket)]`
  }
];

sortingDefinitions.forEach((sort) => algorithms.push({
  ...sort,
  group:'sorting',
  input:'An unordered array of comparable values.',
  output:'The same values arranged from smallest to largest.',
  controls:[['items',8,18,12]],
  draw:(w, h) => drawSorting(w, h, sort.sortKey)
}));

algorithms.push(
  {
    name:'Byte Pair Encoding', short:'BPE', group:'llm', category:'Tokenization',
    summary:'Builds a compact vocabulary by repeatedly merging frequent neighboring symbols.',
    input:'Raw text represented as characters or bytes.',
    process:'Count adjacent pairs, merge the most frequent pair, and repeat.',
    output:'A sequence of reusable subword token IDs.',
    formula:'vocabulary ← vocabulary ∪ most_frequent_pair',
    use:'Open-vocabulary tokenization for GPT-style language models.',
    controls:[['mergeSteps',0,6,4]], draw:drawBPE,
    python:`from collections import Counter

words = [list("lower"), list("newer"), list("lowest")]
for _ in range(6):
    counts = Counter()
    for word in words:
        counts.update(zip(word, word[1:]))
    best = counts.most_common(1)[0][0]
    for word in words:
        i = 0
        while i < len(word) - 1:
            if (word[i], word[i + 1]) == best:
                word[i:i + 2] = ["".join(best)]
            else:
                i += 1`
  },
  {
    name:'Token Embeddings', short:'Embeddings', group:'llm', category:'Representation',
    summary:'Maps discrete token IDs to dense vectors whose geometry can encode meaning.',
    input:'A sequence of integer token IDs and a learned embedding table.',
    process:'Look up one vector row per token and pass the resulting matrix forward.',
    output:'A dense vector for every position in the sequence.',
    formula:'X = E[token_ids]',
    use:'The first learned representation layer of a language model.',
    controls:[['dimensions',4,12,8]], draw:drawEmbeddings,
    python:`import numpy as np

rng = np.random.default_rng(0)
vocab_size, dimensions = 50_000, 8
embedding_table = rng.normal(0, .02, (vocab_size, dimensions))
token_ids = np.array([415, 1288, 318, 257])

# Each token selects one learned row.
embeddings = embedding_table[token_ids]`
  },
  {
    name:'Positional Encoding', short:'Position', group:'llm', category:'Sequence representation',
    summary:'Adds a position-dependent signal so identical tokens at different places remain distinguishable.',
    input:'Token vectors and their positions in the sequence.',
    process:'Generate sinusoidal coordinates or rotate vector pairs by position.',
    output:'Representations that carry both token meaning and order.',
    formula:'PE(pos,2i) = sin(pos / 10000²ⁱ/ᵈ)',
    use:'Preserving word order inside transformer models.',
    controls:[['position',0,7,3],['dimensions',4,12,8]], draw:drawPositional,
    python:`import numpy as np

length, dimensions = 8, 8
position = np.arange(length)[:, None]
frequency = 1 / (10000 ** (np.arange(0, dimensions, 2) / dimensions))
encoding = np.zeros((length, dimensions))
encoding[:, 0::2] = np.sin(position * frequency)
encoding[:, 1::2] = np.cos(position * frequency)

position_aware_tokens = token_embeddings + encoding`
  },
  {
    name:'Scaled Dot-Product Attention', short:'Attention', group:'llm', category:'Attention',
    summary:'Lets each token gather information from other tokens according to learned relevance.',
    input:'Query, key, and value vectors derived from the token sequence.',
    process:'Score query-key similarity, normalize it, then blend the value vectors.',
    output:'A context-aware representation for every token.',
    formula:'Attention(Q,K,V) = softmax(QKᵀ / √dₖ)V',
    use:'Connecting context across a prompt regardless of token distance.',
    controls:[['focusToken',0,5,3]], draw:drawAttention,
    python:`import numpy as np

def softmax(x):
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

Q = X @ W_query
K = X @ W_key
V = X @ W_value
weights = softmax(Q @ K.T / np.sqrt(K.shape[-1]))
context = weights @ V`
  },
  {
    name:'Causal Self-Attention', short:'Causal Mask', group:'llm', category:'Attention',
    summary:'Prevents each token from looking at future tokens during autoregressive generation.',
    input:'Query, key, and value vectors plus token positions.',
    process:'Mask scores above the matrix diagonal before applying softmax.',
    output:'Context vectors built only from the current token and its visible history.',
    formula:'softmax((QKᵀ / √dₖ) + causal_mask)V',
    use:'Training and running decoder-only models without leaking future text.',
    controls:[['focusToken',0,5,4]], draw:drawCausalAttention,
    python:`import numpy as np

def softmax(x):
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

scores = Q @ K.T / np.sqrt(K.shape[-1])
future_positions = np.triu(np.ones_like(scores, dtype=bool), k=1)
scores[future_positions] = -np.inf
weights = softmax(scores)
causal_context = weights @ V`
  },
  {
    name:'Multi-Head Attention', short:'Multi-Head', group:'llm', category:'Attention',
    summary:'Runs several attention projections in parallel so different relationships can be learned.',
    input:'Token representations shared across multiple attention heads.',
    process:'Attend independently in each projected subspace, concatenate, and mix.',
    output:'A representation combining syntactic, semantic, and positional relationships.',
    formula:'MHA(X) = Concat(head₁ … headₕ)Wᴼ',
    use:'Learning several kinds of contextual relationship at once.',
    controls:[['heads',1,6,4]], draw:drawMultiHead,
    python:`import numpy as np

heads = []
for Wq, Wk, Wv in projections:
    Q, K, V = X @ Wq, X @ Wk, X @ Wv
    scores = Q @ K.T / np.sqrt(Q.shape[-1])
    weights = np.exp(scores - scores.max(axis=-1, keepdims=True))
    weights /= weights.sum(axis=-1, keepdims=True)
    heads.append(weights @ V)

multi_head_output = np.concatenate(heads, axis=-1) @ W_output`
  },
  {
    name:'Transformer Block', short:'Transformer', group:'llm', category:'Architecture',
    summary:'Alternates contextual attention with token-wise nonlinear processing and residual paths.',
    input:'A matrix of token representations.',
    process:'Apply attention, residual normalization, an MLP, then another residual normalization.',
    output:'Deeper context-aware token representations.',
    formula:'Y = LN(X + MHA(X)); Z = LN(Y + MLP(Y))',
    use:'The repeated computational building block in modern LLMs.',
    controls:[['layers',1,6,3]], draw:drawTransformer,
    python:`def transformer_block(x):
    attended = multi_head_attention(x)
    x = layer_norm(x + attended)       # residual path
    hidden = gelu(x @ W1 + b1)
    projected = hidden @ W2 + b2
    return layer_norm(x + projected)   # second residual path

for block in blocks:
    tokens = transformer_block(tokens)`
  },
  {
    name:'KV Cache', short:'KV Cache', group:'llm', category:'Inference optimization',
    summary:'Reuses earlier key and value vectors instead of recomputing the whole prompt every step.',
    input:'Cached key-value tensors and the newest token representation.',
    process:'Project only the new token, append its keys and values, then attend over the cache.',
    output:'The next-token context with much less repeated computation.',
    formula:'Kcache ← [Kcache; Knew], Vcache ← [Vcache; Vnew]',
    use:'Accelerating autoregressive LLM chat and long-sequence generation.',
    controls:[['sequenceLength',3,8,6]], draw:drawKVCache,
    python:`import numpy as np

key_cache = np.empty((0, head_dim))
value_cache = np.empty((0, head_dim))

for token in generated_tokens:
    query = token @ W_query
    new_key = token @ W_key
    new_value = token @ W_value
    key_cache = np.vstack([key_cache, new_key])
    value_cache = np.vstack([value_cache, new_value])

    scores = query @ key_cache.T / np.sqrt(head_dim)
    weights = np.exp(scores - scores.max())
    weights /= weights.sum()
    context = weights @ value_cache`
  },
  {
    name:'Next-Token Sampling', short:'Sampling', group:'llm', category:'Decoding',
    summary:'Turns model logits into a probability distribution and chooses the next token.',
    input:'A logit score for every vocabulary token.',
    process:'Scale by temperature, normalize with softmax, then sample or select.',
    output:'One next token appended to the generated sequence.',
    formula:'pᵢ = softmax(logitᵢ / T)',
    use:'Controlling the determinism and variety of generated text.',
    controls:[['temperature',2,20,8]], draw:drawSampling,
    python:`import numpy as np

logits = np.array([3.2, 2.7, 1.8, 1.2, .6])
temperature = .8
scaled = logits / temperature
probabilities = np.exp(scaled - scaled.max())
probabilities /= probabilities.sum()

rng = np.random.default_rng(0)
next_token = rng.choice(len(logits), p=probabilities)`
  },
  {
    name:'Beam Search', short:'Beam Search', group:'llm', category:'Decoding',
    summary:'Keeps several high-scoring partial sequences instead of committing to one token at a time.',
    input:'Candidate next-token probabilities for each partial sequence.',
    process:'Expand every active sequence, score the results, and prune back to the best beams.',
    output:'A high-probability completed sequence.',
    formula:'beams ← topₖ(beams × next_tokens)',
    use:'Structured generation, translation, and sequence-to-sequence decoding.',
    controls:[['beamWidth',1,5,3]], draw:drawBeamSearch,
    python:`beams = [([], 0.0)]
for _ in range(max_length):
    candidates = []
    for tokens, score in beams:
        for token, log_probability in next_token_scores(tokens):
            candidates.append((tokens + [token], score + log_probability))
    beams = sorted(candidates, key=lambda item: item[1], reverse=True)[:beam_width]

best_sequence = beams[0][0]`
  }
);

algorithms.forEach((algorithm) => {
  const notation = MATH_NOTATION[algorithm.name];
  if (!notation) throw new Error(`Missing mathematical notation for ${algorithm.name}`);
  algorithm.formula = notation.expression;
  algorithm.notation = notation.explanation;
});

const CATEGORY_INFO = {
  ml: {
    label:'Machine Learning',
    eyebrow:'ML learning path',
    title:'Build intuition from prediction to representation and decision-making'
  },
  llm: {
    label:'LLM Algorithms',
    eyebrow:'Inside the transformer',
    title:'Follow text from raw tokens through attention to decoded output'
  },
  sorting: {
    label:'Sorting Algorithms',
    eyebrow:'Sorting field guide',
    title:'Compare ten classic ways to turn disorder into ordered data'
  }
};

let current = 0;
let values = {};
let phase = 0;
let animationId = null;
let activeGroup = readRoute().group;
let isPlaying = false;
let playbackSpeed = 1;
let animationStartedAt = 0;
let animationStartedFrom = 0;
let searchQuery = '';

function algorithmSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function readRoute() {
  const [requestedGroup, requestedAlgorithm] = window.location.hash.slice(1).split('/');
  const group = CATEGORY_INFO[requestedGroup] ? requestedGroup : 'ml';
  const match = algorithms.findIndex((algorithm) => algorithm.group === group && algorithmSlug(algorithm.name) === requestedAlgorithm);
  return {group, index:match};
}

function applyTheme(theme, persist = false) {
  const nextTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  document.documentElement.style.colorScheme = nextTheme;
  Object.assign(palette, CANVAS_PALETTES[nextTheme]);

  const toggle = document.getElementById('themeToggle');
  const label = document.getElementById('themeLabel');
  const icon = document.getElementById('themeIcon');
  const switchingTo = nextTheme === 'dark' ? 'light' : 'dark';
  if (toggle) {
    toggle.setAttribute('aria-label', `Switch to ${switchingTo} theme`);
    toggle.setAttribute('aria-pressed', nextTheme === 'dark' ? 'true' : 'false');
    toggle.title = `Switch to ${switchingTo} theme`;
  }
  if (label) label.textContent = `${switchingTo.charAt(0).toUpperCase() + switchingTo.slice(1)} mode`;
  if (icon) icon.textContent = nextTheme === 'dark' ? '☀' : '☾';

  const themeColor = document.getElementById('themeColor');
  if (themeColor) themeColor.content = nextTheme === 'dark' ? '#050d14' : '#f3f7fb';

  if (persist) {
    document.documentElement.dataset.themeSource = 'user';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The visual theme still works when persistent storage is unavailable.
    }
  }
  render();
}

function setupTheme() {
  applyTheme(document.documentElement.dataset.theme);
  const toggle = document.getElementById('themeToggle');
  if (toggle) {
    toggle.onclick = () => {
      const currentTheme = document.documentElement.dataset.theme;
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    };
  }

  const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
  const followSystemTheme = (event) => {
    if (document.documentElement.dataset.themeSource === 'user') return;
    applyTheme(event.matches ? 'dark' : 'light');
  };
  if (systemTheme?.addEventListener) {
    systemTheme.addEventListener('change', followSystemTheme);
  } else {
    systemTheme?.addListener?.(followSystemTheme);
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    if (event.newValue === 'light' || event.newValue === 'dark') {
      document.documentElement.dataset.themeSource = 'user';
      applyTheme(event.newValue);
      return;
    }
    document.documentElement.dataset.themeSource = 'system';
    applyTheme(systemTheme?.matches ? 'dark' : 'light');
  });
}

// Debounce function for resize events
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function controlValueText(key, val) {
  if (key === 'linkage') return LINKAGE_NAMES[val].charAt(0).toUpperCase() + LINKAGE_NAMES[val].slice(1);
  if (key === 'temperature') return (val / 10).toFixed(1);
  if (key === 'learningRate' || key === 'inputA' || key === 'inputB') return (val / 100).toFixed(2);
  if (key === 'threshold' || key === 'projection' || key === 'margin' || key === 'contamination') return `${val}%`;
  if (key === 'focusToken' || key === 'position') return val + 1;
  return val;
}

function describeState(a) {
  const parts = a.controls.map(([key]) => `${label(key)} ${controlValueText(key, values[key])}`);
  return `${a.name}: ${parts.join(', ')}.`;
}

function updateAccessibility(a) {
  const desc = describeState(a);
  canvas.setAttribute('aria-label', `${a.name} visualization. ${desc}`);
  document.getElementById('canvasCaption').textContent = desc;
}

const announceAccessibility = debounce(updateAccessibility, 400);

function showCode(i) {
  const a = algorithms[i];
  codeDialogTitle.textContent = `${a.name} — Python, from scratch`;
  codeDialogBody.textContent = a.python;
  if (window.Prism) Prism.highlightElement(codeDialogBody);
  codeDialog.showModal();
}

document.getElementById('codeDialogClose').onclick = () => codeDialog.close();
codeDialog.addEventListener('click', (e) => { if (e.target === codeDialog) codeDialog.close(); });

codeDialogCopy.onclick = () => {
  const original = codeDialogCopy.textContent;
  const reset = () => setTimeout(() => { codeDialogCopy.textContent = original; }, 1500);
  if (!navigator.clipboard) { codeDialogCopy.textContent = 'Unavailable'; reset(); return; }
  navigator.clipboard.writeText(codeDialogBody.textContent)
    .then(() => { codeDialogCopy.textContent = 'Copied!'; reset(); })
    .catch(() => { codeDialogCopy.textContent = 'Copy failed'; reset(); });
};

function groupIndexes(group = activeGroup) {
  return algorithms.map((algorithm, index) => ({algorithm, index}))
    .filter((item) => item.algorithm.group === group);
}

function renderCatalog() {
  const nav = document.getElementById('algorithmNav');
  const map = document.getElementById('learningMap');
  nav.innerHTML = '';
  map.innerHTML = '';
  const group = groupIndexes();
  const visible = group.filter(({algorithm}) => algorithm.name.toLowerCase().includes(searchQuery));
  visible.forEach(({algorithm:a, index:i}) => {
    const position = group.findIndex((item) => item.index === i);
    const navWrap = document.createElement('div'); navWrap.className = 'nav-button-wrap';
    const b = document.createElement('button'); b.className = 'nav-button';
    b.innerHTML = `<span class="nav-index">${String(position+1).padStart(2,'0')}</span><strong>${a.short}</strong><small>${a.category}</small>`;
    b.onclick = () => load(i);
    b.setAttribute('data-index', i);
    b.setAttribute('aria-label', `Algorithm ${position+1}: ${a.name}`);
    const selected = i === current;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-current', selected ? 'true' : 'false');
    navWrap.appendChild(b);
    const navCodeBtn = document.createElement('button');
    navCodeBtn.type = 'button';
    navCodeBtn.className = 'code-btn nav-code-btn';
    navCodeBtn.textContent = '</>';
    navCodeBtn.setAttribute('aria-label', `View Python code for ${a.name}`);
    navCodeBtn.onclick = () => { load(i); showCode(i); };
    navWrap.appendChild(navCodeBtn);
    nav.appendChild(navWrap);
  });
  if (!visible.length) {
    const empty = document.createElement('p');
    empty.className = 'catalog-empty';
    empty.textContent = `No ${CATEGORY_INFO[activeGroup].label.toLowerCase()} match “${searchQuery}”.`;
    nav.appendChild(empty);
  }
  group.forEach(({algorithm:a, index:i}, position) => {
    const li = document.createElement('li');
    li.setAttribute('data-index', i);
    const selected = i === current;
    li.classList.toggle('active', selected);
    const lessonButton = document.createElement('button');
    lessonButton.type = 'button';
    lessonButton.className = 'map-lesson-button';
    lessonButton.textContent = a.name;
    lessonButton.setAttribute('aria-label', `Open step ${position+1}: ${a.name}`);
    lessonButton.setAttribute('aria-current', selected ? 'true' : 'false');
    lessonButton.onclick = () => load(i);
    li.appendChild(lessonButton);
    const codeBtn = document.createElement('button');
    codeBtn.type = 'button';
    codeBtn.className = 'code-btn';
    codeBtn.textContent = '</>';
    codeBtn.setAttribute('aria-label', `View Python code for ${a.name}`);
    codeBtn.onclick = (e) => { e.stopPropagation(); load(i); showCode(i); };
    li.appendChild(codeBtn);
    map.appendChild(li);
  });
  const info = CATEGORY_INFO[activeGroup];
  document.getElementById('mapEyebrow').textContent = info.eyebrow;
  document.getElementById('mapTitle').textContent = info.title;
  document.getElementById('algorithmNavPanel').setAttribute('aria-labelledby', `catalog-tab-${activeGroup}`);
  document.getElementById('catalogStatus').textContent = searchQuery
    ? `${visible.length} ${visible.length === 1 ? 'match' : 'matches'} in ${info.label}.`
    : `${group.length} algorithms in ${info.label}.`;
  document.querySelectorAll('.catalog-tab').forEach((button) => {
    const selected = button.dataset.group === activeGroup;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.tabIndex = selected ? 0 : -1;
  });
}

function setGroup(group) {
  if (!CATEGORY_INFO[group]) return;
  activeGroup = group;
  history.replaceState(null, '', `#${group}`);
  renderCatalog();
  const first = groupIndexes()[0];
  if (first) load(first.index);
}

function navigate(offset) {
  const group = groupIndexes();
  const position = Math.max(0, group.findIndex((item) => item.index === current));
  load(group[(position + offset + group.length) % group.length].index);
}

function init() {
  setupTheme();
  document.fonts?.ready.then(() => render());
  const tabs = document.getElementById('catalogTabs');
  Object.entries(CATEGORY_INFO).forEach(([group, info]) => {
    const count = groupIndexes(group).length;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-tab';
    button.dataset.group = group;
    button.id = `catalog-tab-${group}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'algorithmNavPanel');
    button.innerHTML = `${info.label}<span>${count}</span>`;
    button.onclick = () => setGroup(group);
    button.onkeydown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      event.stopPropagation();
      const groups = Object.keys(CATEGORY_INFO);
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const nextGroup = groups[(groups.indexOf(group) + direction + groups.length) % groups.length];
      setGroup(nextGroup);
      document.getElementById(`catalog-tab-${nextGroup}`).focus();
    };
    tabs.appendChild(button);
  });
  document.getElementById('demoCount').textContent = algorithms.length;
  document.getElementById('pathCount').textContent = Object.keys(CATEGORY_INFO).length;
  document.getElementById('startExploring').onclick = () => document.getElementById('explorer').scrollIntoView({behavior:'smooth', block:'start'});
  const search = document.getElementById('algorithmSearch');
  search.oninput = (event) => {
    searchQuery = event.target.value.trim().toLowerCase();
    renderCatalog();
  };
  renderCatalog();
  document.getElementById('previousButton').onclick = () => navigate(-1);
  document.getElementById('nextButton').onclick = () => navigate(1);
  document.getElementById('resetButton').onclick = () => load(current);
  document.getElementById('viewCodeButton').onclick = () => showCode(current);
  document.getElementById('animateButton').onclick = togglePlayback;
  document.getElementById('replayButton').onclick = replay;
  document.getElementById('stepBackButton').onclick = () => stepPhase(-1);
  document.getElementById('stepForwardButton').onclick = () => stepPhase(1);
  document.getElementById('timeline').oninput = (event) => {
    pauseAnimation();
    setPhase(Number(event.target.value) / 1000);
  };
  document.getElementById('speedSelect').onchange = (event) => {
    playbackSpeed = Number(event.target.value);
    if (isPlaying) {
      pauseAnimation();
      startAnimation();
    }
  };

  // Debounced resize for performance
  window.addEventListener('resize', debounce(render, 100));

  window.addEventListener('keydown', (e) => {
    // Let native controls (range sliders, etc.) handle their own arrow/Home/End behavior
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); navigate(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); navigate(1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); navigate(-1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); navigate(1); }
    if (e.key === 'Home') { e.preventDefault(); load(groupIndexes()[0].index); }
    if (e.key === 'End') { e.preventDefault(); load(groupIndexes().at(-1).index); }
  });

  window.addEventListener('hashchange', () => {
    const route = readRoute();
    activeGroup = route.group;
    renderCatalog();
    load(route.index >= 0 ? route.index : groupIndexes()[0].index);
  });
  
  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(animationId);
  });
  
  const route = readRoute();
  load(route.index >= 0 ? route.index : groupIndexes()[0].index);
}

function load(index) {
  pauseAnimation(); current = index; values = {};
  const a = algorithms[index];
  phase = 0;
  if (a.group !== activeGroup) {
    activeGroup = a.group;
    renderCatalog();
  }
  const routeHash = `#${a.group}/${algorithmSlug(a.name)}`;
  if (window.location.hash !== routeHash) history.replaceState(null, '', routeHash);
  const documentationLink = document.getElementById('documentationLink');
  documentationLink.href = `docs/${a.group}/${algorithmSlug(a.name)}/`;
  documentationLink.setAttribute('aria-label', `Read the ${a.name} documentation`);
  ['algorithmTitle','algorithmCategory','algorithmSummary','algorithmInput','algorithmProcess','algorithmOutput','algorithmFormula','algorithmUse'].forEach(id => {
    const key = id.replace('algorithm','').toLowerCase();
    const prop = key === 'title' ? 'name' : key;
    document.getElementById(id).textContent = a[prop];
  });
  document.getElementById('algorithmNotation').textContent = a.notation;
  const group = groupIndexes();
  const position = group.findIndex((item) => item.index === index);
  document.getElementById('stepLabel').textContent = `${CATEGORY_INFO[activeGroup].label} · ${position+1} of ${group.length}`;
  [...document.querySelectorAll('.nav-button')].forEach((b)=>{
    const selected = Number(b.dataset.index) === index;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-current', selected ? 'true' : 'false');
  });
  [...document.querySelectorAll('.learning-map li')].forEach((li)=>{
    const selected = Number(li.dataset.index) === index;
    li.classList.toggle('active', selected);
    li.querySelector('.map-lesson-button')?.setAttribute('aria-current', selected ? 'true' : 'false');
  });
  const controls = document.getElementById('controls'); controls.innerHTML='';
  a.controls.forEach(([key,min,max,val]) => {
    values[key]=val;
    const ctrlId = `ctrl-${key}`;
    const wrap=document.createElement('div'); wrap.className='control';
    const step=Number.isInteger(val)?1:.1;
    wrap.innerHTML=`<div class="control-row"><label for="${ctrlId}">${label(key)}</label><output for="${ctrlId}">${controlValueText(key,val)}</output></div><input id="${ctrlId}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-key="${key}">`;
    const input=wrap.querySelector('input'), output=wrap.querySelector('output');
    input.setAttribute('aria-valuetext', controlValueText(key,val));
    input.oninput=e=>{
      const v=Number(e.target.value); values[key]=v;
      output.textContent=controlValueText(key,v);
      input.setAttribute('aria-valuetext', controlValueText(key,v));
      render();
      announceAccessibility(a);
    };
    controls.appendChild(wrap);
  });
  updateAccessibility(a);
  syncPlayback();
  render();
}

function label(s){return CONTROL_LABELS[s] || s.replace(/([A-Z])/g,' $1').replace(/^\s*/,'').replace(/^./,m=>m.toUpperCase());}

function animationDuration() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 350;
  return algorithms[current].group === 'sorting' ? 5200 : 2600;
}

function syncPlayback() {
  const timeline = document.getElementById('timeline');
  const output = document.getElementById('timelineOutput');
  const playLabel = document.getElementById('playLabel');
  const playIcon = document.getElementById('playIcon');
  const status = document.getElementById('playbackStatus');
  if (timeline) timeline.value = Math.round(phase * 1000);
  if (output) output.textContent = `${Math.round(phase * 100)}%`;
  if (playLabel) playLabel.textContent = isPlaying ? 'Pause animation' : phase >= 1 ? 'Replay animation' : 'Play animation';
  if (playIcon) playIcon.textContent = isPlaying ? 'Ⅱ' : phase >= 1 ? '↺' : '▶';
  if (status) {
    const state = isPlaying ? 'playing' : phase >= 1 ? 'complete' : phase > 0 ? 'paused' : 'ready';
    status.dataset.state = state;
    status.textContent = state.charAt(0).toUpperCase() + state.slice(1);
  }
  const button = document.getElementById('animateButton');
  if (button) {
    button.setAttribute('aria-label', isPlaying ? 'Pause animation' : phase >= 1 ? 'Replay animation' : 'Play animation');
    button.classList.toggle('is-playing', isPlaying);
  }
}

function setPhase(nextPhase) {
  phase = Math.max(0, Math.min(1, nextPhase));
  syncPlayback();
  render();
}

function pauseAnimation() {
  cancelAnimationFrame(animationId);
  animationId = null;
  isPlaying = false;
  syncPlayback();
}

function startAnimation() {
  if (phase >= 1) phase = 0;
  isPlaying = true;
  animationStartedAt = performance.now();
  animationStartedFrom = phase;
  syncPlayback();
  const duration = animationDuration() / playbackSpeed;
  function tick(time) {
    if (!isPlaying) return;
    const elapsed = (time - animationStartedAt) / duration;
    phase = Math.min(1, animationStartedFrom + elapsed);
    syncPlayback();
    render();
    if (phase < 1) animationId = requestAnimationFrame(tick);
    else pauseAnimation();
  }
  animationId = requestAnimationFrame(tick);
}

function togglePlayback() {
  if (isPlaying) pauseAnimation();
  else startAnimation();
}

function replay() {
  pauseAnimation();
  phase = 0;
  startAnimation();
}

function stepPhase(direction) {
  pauseAnimation();
  const algorithm = algorithms[current];
  let increment = .08;
  if (algorithm.group === 'sorting') {
    const states = buildSortTrace(algorithm.sortKey, values.items);
    increment = 1 / Math.max(1, states.length - 1);
  }
  setPhase(phase + increment * direction);
}
function render(){
  if (!canvas || !ctx) return;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  
  const targetWidth = Math.round(rect.width * dpr);
  const targetHeight = Math.round(rect.height * dpr);
  
  // Only resize if dimensions changed
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  algorithms[current].draw(rect.width, rect.height);
  drawStageChrome(rect.width, rect.height);
}

function clear(w,h){
  ctx.clearRect(0,0,w,h);
  const gradient=ctx.createRadialGradient(w*.48,h*.4,20,w*.48,h*.4,Math.max(w,h)*.72);
  gradient.addColorStop(0,palette.glow);gradient.addColorStop(1,palette.bg);
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=palette.grid;ctx.lineWidth=1;
  for(let x=30;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=30;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
}
function axes(w,h){ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(65,25);ctx.lineTo(65,h-50);ctx.lineTo(w-30,h-50);ctx.stroke()}
function point(x,y,color,r=6){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle=palette.pointStroke;ctx.lineWidth=1;ctx.stroke()}
function text(t,x,y,size=14,color=palette.muted,align='left'){ctx.fillStyle=color;ctx.font=`700 ${size}px "Carlito", "Calibri", "Segoe UI", sans-serif`;ctx.textAlign=align;ctx.fillText(t,x,y)}
function mathText(t,x,y,size=14,color=palette.muted,align='left'){ctx.fillStyle=color;ctx.font=`600 ${size}px "Cambria Math", "STIX Two Math", "Noto Sans Math", serif`;ctx.textAlign=align;ctx.fillText(t,x,y)}
function seeded(i){const x=Math.sin(i*999.17)*43758.5453;return x-Math.floor(x)}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
function ease(t){return 1-Math.pow(1-Math.max(0,Math.min(1,t)),3)}
function drawStageChrome(w,h){
  const progress=ease(phase),stage=phase<.12?'INPUT':phase<.9?'PROCESS':'RESULT';
  ctx.save();
  ctx.fillStyle=palette.stageBg;ctx.strokeStyle=palette.stageStroke;ctx.lineWidth=1;roundRect(14,14,86,27,9);ctx.fill();ctx.stroke();
  text(stage,57,32,10,phase>=.9?palette.teal:palette.muted,'center');
  ctx.fillStyle=palette.stageRail;ctx.fillRect(0,h-4,w,4);
  const rail=ctx.createLinearGradient(0,0,w,0);rail.addColorStop(0,palette.blue);rail.addColorStop(1,palette.teal);
  ctx.fillStyle=rail;ctx.fillRect(0,h-4,w*progress,4);
  ctx.restore()
}

function tokenBox(label,x,y,width,color=palette.blue,active=false){
  ctx.fillStyle=active?`${color}38`:palette.tokenBg;ctx.strokeStyle=active?color:palette.line;ctx.lineWidth=active?2:1;
  roundRect(x,y,width,38,10);ctx.fill();ctx.stroke();text(label,x+width/2,y+24,12,active?palette.text:palette.muted,'center')
}

function drawBPE(w,h){
  clear(w,h);
  const stages=[
    ['l','o','w','e','r','␠','n','e','w','e','r'],
    ['l','o','w','er','␠','n','e','w','er'],
    ['l','ow','er','␠','n','e','w','er'],
    ['low','er','␠','n','e','w','er'],
    ['low','er','␠','n','ew','er'],
    ['lower','␠','n','ew','er'],
    ['lower','␠','newer']
  ];
  const target=values.mergeSteps,stage=Math.min(target,Math.floor(ease(phase)*(target+1))),tokens=stages[stage];
  text('lower  newer',w/2,72,24,palette.text,'center');text('raw text',w/2,96,11,palette.muted,'center');
  const boxGap=w<500?4:8,rawWidths=tokens.map(token=>Math.max(42,token.length*15+22)),available=w-48-boxGap*(tokens.length-1),scale=Math.min(1,available/rawWidths.reduce((sum,value)=>sum+value,0)),widths=rawWidths.map(value=>value*scale),total=widths.reduce((sum,value)=>sum+value,0)+(tokens.length-1)*boxGap,start=Math.max(24,(w-total)/2),y=h*.46;
  let x=start;tokens.forEach((token,index)=>{const merged=token.length>1&&token!=='␠';tokenBox(token,x,y,widths[index],merged?palette.teal:palette.blue,merged);x+=widths[index]+boxGap});
  const vocab=[...new Set(tokens.filter(token=>token.length>1&&token!=='␠'))];
  text(stage?`merge ${stage} of ${target} · vocabulary gained ${vocab.map(v=>`“${v}”`).join(', ')||'subwords'}`:'start with characters and count adjacent pairs',w/2,h-76,14,stage?palette.teal:palette.muted,'center')
}

function drawEmbeddings(w,h){
  clear(w,h);
  const tokens=['The','model','learns','context'],dimensions=values.dimensions,progress=ease(phase),visible=Math.ceil(dimensions*progress);
  const left=42,tokenWidth=Math.min(116,w*.22),matrixLeft=left+tokenWidth+42,cellW=(w-matrixLeft-32)/dimensions,cellH=Math.min(50,(h-120)/tokens.length);
  tokens.forEach((token,row)=>{
    tokenBox(token,left,86+row*cellH,tokenWidth,palette.blue,row<Math.ceil(tokens.length*progress));
    for(let col=0;col<dimensions;col++){
      const value=Math.sin((row+1)*(col+2)*1.7),x=matrixLeft+col*cellW,y=86+row*cellH;
      ctx.globalAlpha=col<visible?1:.12;ctx.fillStyle=value>0?`rgba(110,231,210,${.2+Math.abs(value)*.7})`:`rgba(255,123,139,${.2+Math.abs(value)*.65})`;roundRect(x,y,Math.max(4,cellW-4),cellH-8,5);ctx.fill();ctx.globalAlpha=1
    }
  });
  ctx.strokeStyle=palette.warm;ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(left+tokenWidth+8,h*.5);ctx.lineTo(matrixLeft-8,h*.5);ctx.stroke();ctx.setLineDash([]);
  text('token IDs',left+tokenWidth/2,56,12,palette.muted,'center');text(`${dimensions}D learned vectors`,matrixLeft+(w-matrixLeft-32)/2,56,12,palette.teal,'center');
  text(`${visible} of ${dimensions} dimensions revealed`,w/2,h-42,13,palette.text,'center')
}

function drawPositional(w,h){
  clear(w,h);
  const rows=8,cols=values.dimensions,left=80,top=82,cellW=(w-left-35)/cols,cellH=(h-top-72)/rows,selected=values.position,reveal=Math.ceil(cols*ease(phase));
  for(let row=0;row<rows;row++){
    text(String(row+1),left-20,top+row*cellH+cellH*.62,11,row===selected?palette.warm:palette.muted,'center');
    for(let col=0;col<cols;col++){
      const frequency=Math.pow(10000,-(2*Math.floor(col/2))/cols),value=col%2?Math.cos(row*frequency):Math.sin(row*frequency);
      ctx.globalAlpha=col<reveal?1:.1;ctx.fillStyle=value>=0?`rgba(122,162,255,${.18+Math.abs(value)*.75})`:`rgba(255,191,105,${.18+Math.abs(value)*.75})`;
      ctx.fillRect(left+col*cellW+1,top+row*cellH+1,cellW-3,cellH-3);ctx.globalAlpha=1
    }
  }
  ctx.strokeStyle=palette.warm;ctx.lineWidth=2;ctx.strokeRect(left-3,top+selected*cellH-2,w-left-29,cellH+1);
  text('position',left-20,55,11,palette.muted,'center');text('sin / cos frequencies →',left,55,12,palette.text);
  text(`position ${selected+1} receives a unique ${cols}D signal`,w/2,h-34,13,palette.teal,'center')
}

function drawAttention(w,h){
  clear(w,h);
  const tokens=['The','small','model','reads','long','context'],focus=values.focusToken,progress=ease(phase),left=54,gap=(w-108)/(tokens.length-1),top=105,bottom=h-105;
  const weights=tokens.map((_,i)=>.12+.88*Math.abs(Math.sin((focus+1)*(i+2)*.73)));
  tokens.forEach((token,i)=>tokenBox(token,left+i*gap-38,top,76,i===focus?palette.warm:palette.blue,i===focus));
  tokens.forEach((token,i)=>{
    const x=left+i*gap,weight=weights[i];ctx.strokeStyle=`rgba(110,231,210,${.08+weight*.78*progress})`;ctx.lineWidth=1+weight*7*progress;ctx.beginPath();ctx.moveTo(left+focus*gap,top+40);ctx.quadraticCurveTo((x+left+focus*gap)/2,h*.48,x,bottom);ctx.stroke();point(x,bottom,palette.teal,4+weight*5*progress);text(`${Math.round(weight*100)}%`,x,bottom+28,10,palette.muted,'center')
  });
  text(`query: “${tokens[focus]}”`,left+focus*gap,72,13,palette.warm,'center');text('weighted value vectors',w/2,h-45,13,palette.teal,'center')
}

function drawMultiHead(w,h){
  clear(w,h);
  const heads=values.heads,progress=ease(phase),colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff','#62a6ff'],left=38,gap=10,panelW=(w-left*2-gap*(heads-1))/heads,top=82,panelH=h-150;
  for(let head=0;head<heads;head++){
    const x=left+head*(panelW+gap),color=colors[head%colors.length],active=head<Math.ceil(heads*progress);
    ctx.globalAlpha=active?1:.13;ctx.fillStyle='rgba(18,36,58,.72)';ctx.strokeStyle=color;ctx.lineWidth=active?2:1;roundRect(x,top,panelW,panelH,12);ctx.fill();ctx.stroke();
    text(`H${head+1}`,x+panelW/2,top+24,11,color,'center');
    for(let row=0;row<4;row++){const y1=top+52+row*(panelH-78)/3,target=(row+head*2)%4,y2=top+52+target*(panelH-78)/3;point(x+18,y1,palette.muted,3);point(x+panelW-18,y2,color,3);ctx.strokeStyle=`${color}99`;ctx.lineWidth=1+(row===head%4?3:0);ctx.beginPath();ctx.moveTo(x+22,y1);ctx.lineTo(x+panelW-22,y2);ctx.stroke()}
    ctx.globalAlpha=1
  }
  text(`${heads} parallel views of the same sequence`,w/2,48,14,palette.text,'center');text('concatenate → project',w/2,h-34,13,palette.teal,'center')
}

function drawTransformer(w,h){
  clear(w,h);
  const stages=['Token input','Multi-head attention','Add & normalize','Feed-forward MLP','Add & normalize','Context output'],colors=[palette.blue,palette.teal,palette.warm,palette.blue,palette.warm,palette.teal],visible=Math.ceil(stages.length*ease(phase)),boxW=Math.min(280,w*.48),boxH=42,startY=62,gap=(h-135-boxH)/(stages.length-1);
  stages.forEach((stage,index)=>{
    const x=w/2-boxW/2,y=startY+index*gap,active=index<visible;
    if(index&&index<visible){ctx.strokeStyle=colors[index];ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w/2,y-gap+boxH);ctx.lineTo(w/2,y);ctx.stroke();text('↓',w/2,y-8,15,colors[index],'center')}
    ctx.globalAlpha=active?1:.14;ctx.fillStyle=active?`${colors[index]}20`:'rgba(18,36,58,.6)';ctx.strokeStyle=colors[index];ctx.lineWidth=2;roundRect(x,y,boxW,boxH,12);ctx.fill();ctx.stroke();text(stage,x+boxW/2,y+26,13,active?palette.text:palette.muted,'center');ctx.globalAlpha=1
    if((index===2||index===4)&&active){ctx.strokeStyle='rgba(255,191,105,.45)';ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(x-18,y+boxH/2);ctx.quadraticCurveTo(x-64,y-gap/2,x-18,y-gap+boxH/2);ctx.stroke();ctx.setLineDash([])}
  });
  text(`${values.layers}× repeated transformer ${values.layers===1?'layer':'layers'}`,w/2,h-28,13,palette.teal,'center')
}

function drawSampling(w,h){
  clear(w,h);
  const tokens=['the','a','new','model','idea'],base=[3.2,2.7,1.8,1.2,.6],temperature=values.temperature/10,scaled=base.map(value=>value/temperature),maxLogit=Math.max(...scaled),exp=scaled.map(value=>Math.exp(value-maxLogit)),sum=exp.reduce((a,b)=>a+b,0),prob=exp.map(value=>value/sum),left=72,barArea=w-144,gap=14,barW=(barArea-gap*(tokens.length-1))/tokens.length,baseY=h-82,maxH=h-190,progress=ease(phase);
  text('“The language model predicts”',w/2,65,18,palette.text,'center');
  tokens.forEach((token,index)=>{const height=Math.max(1,prob[index]*maxH*2.2*progress),x=left+index*(barW+gap),y=baseY-height;ctx.fillStyle=index===prob.indexOf(Math.max(...prob))?palette.teal:palette.blue;roundRect(x,y,barW,height,Math.min(8,height/2));ctx.fill();text(`${Math.round(prob[index]*100)}%`,x+barW/2,y-10,11,palette.text,'center');tokenBox(token,x,baseY+10,barW,index===0?palette.teal:palette.blue,index===0&&phase>.85)});
  mathText(`T = ${temperature.toFixed(1)} · ${temperature<.7?'focused':temperature>1.2?'diverse':'balanced'} distribution`,w/2,h-24,13,palette.muted,'center')
}

function drawBeamSearch(w,h){
  clear(w,h);
  const width=values.beamWidth,depth=4,levels=Math.ceil(depth*ease(phase)),top=72,levelGap=(h-135)/(depth-1),colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];
  let parents=[{x:w/2,score:1,label:'<s>'}];point(w/2,top,palette.text,7);text('<s>',w/2,top-14,11,palette.muted,'center');
  for(let level=1;level<depth;level++){
    const candidates=[];parents.forEach((parent,parentIndex)=>{for(let branch=0;branch<2;branch++){const score=parent.score*(.55+.4*seeded(level*20+parentIndex*3+branch)),label=['the','model','learns','fast','today','well'][(level*2+parentIndex+branch)%6];candidates.push({parent,score,label})}});
    candidates.sort((a,b)=>b.score-a.score);const kept=candidates.slice(0,width),y=top+level*levelGap;
    kept.forEach((node,index)=>{node.x=(index+.5)*w/kept.length;if(level<levels){ctx.strokeStyle=colors[index%colors.length];ctx.lineWidth=1+node.score*3;ctx.beginPath();ctx.moveTo(node.parent.x,top+(level-1)*levelGap);ctx.lineTo(node.x,y);ctx.stroke();point(node.x,y,colors[index%colors.length],6);text(node.label,node.x,y+22,10,palette.text,'center');text(node.score.toFixed(2),node.x,y-12,9,palette.muted,'center')}});
    parents=kept
  }
  text(`${width} ${width===1?'beam':'beams'} survive each pruning step`,w/2,42,14,palette.text,'center');text(levels===depth?'best sequence selected':'expand candidates → score → prune',w/2,h-27,13,levels===depth?palette.teal:palette.muted,'center')
}

function drawRidge(w,h){
  clear(w,h);axes(w,h);
  const alpha=values.alpha/100, slope=1.05*(1-alpha*.72), pts=[];
  for(let i=0;i<24;i++){
    const x=82+i*(w-142)/23, ideal=h-88-(i/23)*(h-190)*.72;
    const y=ideal+(seeded(i+14)-.5)*64;pts.push([x,y]);point(x,y,palette.blue,5)
  }
  const endY=h-88-(h-190)*.72*slope*phase;
  ctx.strokeStyle=palette.teal;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(78,h-88);ctx.lineTo(w-40,endY);ctx.stroke();
  ctx.strokeStyle='rgba(255,191,105,.55)';ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(78,h-88);ctx.lineTo(w-40,h-88-(h-190)*.72*phase);ctx.stroke();ctx.setLineDash([]);
  mathText(`α = ${values.alpha} · β₁ = ${(slope*phase).toFixed(2)}`,w/2,42,15,palette.text,'center');
  text('unregularized',w-160,70,12,palette.warm);text('ridge fit',w-160,92,12,palette.teal)
}

function drawGMM(w,h){
  clear(w,h);axes(w,h);
  const k=values.components, colors=[palette.teal,palette.blue,palette.warm,palette.red];
  const centers=Array.from({length:k},(_,i)=>[105+(i+.5)*(w-180)/k, h*.38+(i%2)*h*.25]);
  centers.forEach((center,i)=>{
    const rx=(w/(k+2))*(.3+.7*phase), ry=(55+i*8)*(.3+.7*phase);
    ctx.fillStyle=`${colors[i]}20`;ctx.strokeStyle=colors[i];ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(center[0],center[1],rx,ry,i%2?.28:-.2,0,Math.PI*2);ctx.fill();ctx.stroke()
  });
  for(let i=0;i<42;i++){
    const primary=i%k, secondary=(primary+1)%k, blend=.16*seeded(i+90);
    const x=centers[primary][0]*(1-blend)+centers[secondary][0]*blend+(seeded(i)-.5)*95;
    const y=centers[primary][1]+(seeded(i+40)-.5)*100;
    point(x,y,colors[primary],5)
  }
  text(`${k} Gaussian components · overlapping areas show soft membership`,w/2,42,15,palette.text,'center')
}

function drawIsolation(w,h){
  clear(w,h);axes(w,h);
  const sensitivity=values.contamination/100, pts=[];
  for(let i=0;i<34;i++)pts.push({x:w*.5+(seeded(i)-.5)*w*.42,y:h*.54+(seeded(i+40)-.5)*h*.42,anomaly:false});
  pts.push({x:w*.84,y:h*.22,anomaly:true},{x:w*.16,y:h*.76,anomaly:true},{x:w*.78,y:h*.82,anomaly:true});
  const visibleCuts=Math.floor((4+sensitivity*20)*phase);
  for(let i=0;i<visibleCuts;i++){
    ctx.strokeStyle=i>visibleCuts-4?'rgba(255,123,139,.58)':'rgba(122,162,255,.28)';
    ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.beginPath();
    if(i%2){const x=75+seeded(i+200)*(w-115);ctx.moveTo(x,60);ctx.lineTo(x,h-55)}
    else{const y=60+seeded(i+220)*(h-120);ctx.moveTo(65,y);ctx.lineTo(w-35,y)}
    ctx.stroke()
  }
  ctx.setLineDash([]);
  pts.forEach((p)=>point(p.x,p.y,p.anomaly?palette.red:palette.blue,p.anomaly?8:5));
  text(`${visibleCuts} random cuts · isolated points receive higher anomaly scores`,w/2,42,15,palette.text,'center')
}

function drawAutoencoder(w,h){
  clear(w,h);
  const bottleneck=values.bottleneck, layerCounts=[6,4,bottleneck,4,6], xs=[.1,.3,.5,.7,.9];
  const coords=layerCounts.map((count,li)=>Array.from({length:count},(_,i)=>({x:xs[li]*w,y:h*.2+(i+.5)*(h*.62)/count})));
  for(let li=1;li<coords.length;li++)coords[li-1].forEach((a)=>coords[li].forEach((b)=>{
    ctx.strokeStyle=`rgba(122,162,255,${.08+.24*phase})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
  }));
  coords.forEach((layer,li)=>layer.forEach((p,i)=>{
    const reconstruction=li===4, strength=.35+.65*Math.abs(Math.sin(i+li+bottleneck));
    point(p.x,p.y,reconstruction?palette.warm:li===2?palette.teal:palette.blue,10+strength*3*phase)
  }));
  text('input',w*.1,48,14,palette.muted,'center');text('encoder',w*.3,48,14,palette.muted,'center');
  text(`${bottleneck}D code`,w*.5,48,14,palette.teal,'center');text('decoder',w*.7,48,14,palette.muted,'center');text('reconstruction',w*.9,48,14,palette.warm,'center')
}

function drawQLearning(w,h){
  clear(w,h);
  const size=5, gap=8, gridSize=Math.min(w*.62,h*.75), cell=(gridSize-gap*(size-1))/size;
  const left=(w-gridSize)/2, top=(h-gridSize)/2+18, trained=values.episodes/100*phase;
  const obstacle=new Set(['1,1','1,2','3,2']);
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=left+col*(cell+gap),y=top+row*(cell+gap),key=`${row},${col}`;
    ctx.fillStyle=obstacle.has(key)?'rgba(255,123,139,.22)':row===4&&col===4?'rgba(98,214,197,.24)':'rgba(122,162,255,.1)';
    ctx.strokeStyle=obstacle.has(key)?palette.red:row===4&&col===4?palette.teal:palette.line;ctx.lineWidth=2;roundRect(x,y,cell,cell,9);ctx.fill();ctx.stroke();
    if(!obstacle.has(key)&&!(row===4&&col===4)){
      const preferRight=col<4&&(!obstacle.has(`${row},${col+1}`)||trained<.35), glyph=preferRight?'→':'↓';
      text(glyph,x+cell/2,y+cell/2+7,20,`rgba(239,246,255,${.25+.7*trained})`,'center')
    }
  }
  const path=[[0,0],[0,1],[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[4,4]];
  const visible=Math.max(1,Math.floor(path.length*trained));
  ctx.strokeStyle=palette.warm;ctx.lineWidth=5;ctx.beginPath();
  path.slice(0,visible).forEach(([row,col],i)=>{const x=left+col*(cell+gap)+cell/2,y=top+row*(cell+gap)+cell/2;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
  text('S',left+cell/2,top+cell/2+6,16,palette.text,'center');text('G',left+4*(cell+gap)+cell/2,top+4*(cell+gap)+cell/2+6,16,palette.text,'center');
  text(`${Math.round(values.episodes*phase)} training episodes · policy improves toward reward`,w/2,42,15,palette.text,'center')
}

function sortingInput(size) {
  return Array.from({length:size},(_,i)=>Math.round(8+seeded(i+311)*91));
}

function buildSortTrace(kind,size) {
  const a=sortingInput(size), states=[];
  const snapshot=(active=[],settled=[],note='Comparing values',meta={})=>states.push({array:[...a],active:[...active],settled:[...settled],note,meta});
  snapshot([],[],'Unsorted input');

  if(kind==='bubble'){
    for(let end=a.length-1;end>0;end--){let swapped=false;for(let i=0;i<end;i++){snapshot([i,i+1],Array.from({length:a.length-1-end},(_,j)=>a.length-1-j),'Compare neighbors');if(a[i]>a[i+1]){[a[i],a[i+1]]=[a[i+1],a[i]];swapped=true;snapshot([i,i+1],[],'Swap out-of-order pair')}}snapshot([],Array.from({length:a.length-end},(_,j)=>a.length-1-j),'Largest value settled');if(!swapped)break}
  } else if(kind==='selection'){
    for(let start=0;start<a.length-1;start++){let min=start;for(let j=start+1;j<a.length;j++){snapshot([min,j],Array.from({length:start},(_,i)=>i),'Scan for the minimum');if(a[j]<a[min])min=j}[a[start],a[min]]=[a[min],a[start]];snapshot([start,min],Array.from({length:start+1},(_,i)=>i),'Place minimum')}
  } else if(kind==='insertion'){
    for(let i=1;i<a.length;i++){const current=a[i];let j=i-1;snapshot([i],Array.from({length:i},(_,k)=>k),'Pick next value');while(j>=0&&a[j]>current){a[j+1]=a[j];snapshot([j,j+1],[],'Shift larger value right');j--}a[j+1]=current;snapshot([j+1],Array.from({length:i+1},(_,k)=>k),'Insert into sorted prefix')}
  } else if(kind==='merge'){
    const mergeSort=(lo,hi)=>{if(hi-lo<2)return;const mid=Math.floor((lo+hi)/2);mergeSort(lo,mid);mergeSort(mid,hi);const merged=[];let i=lo,j=mid;while(i<mid&&j<hi)merged.push(a[i]<=a[j]?a[i++]:a[j++]);while(i<mid)merged.push(a[i++]);while(j<hi)merged.push(a[j++]);merged.forEach((value,k)=>{a[lo+k]=value;snapshot([lo+k],Array.from({length:hi-lo},(_,x)=>lo+x),'Merge ordered runs',{range:[lo,hi-1]})})};mergeSort(0,a.length)
  } else if(kind==='quick'){
    const quick=(lo,hi)=>{if(lo>=hi)return;const pivot=a[hi];let i=lo;snapshot([hi],[],'Choose pivot',{pivot:hi});for(let j=lo;j<hi;j++){snapshot([j,hi],[],'Compare with pivot',{pivot:hi});if(a[j]<=pivot){[a[i],a[j]]=[a[j],a[i]];snapshot([i,j],[],'Move below pivot');i++}}[a[i],a[hi]]=[a[hi],a[i]];snapshot([i], [i], 'Pivot reaches final position',{pivot:i});quick(lo,i-1);quick(i+1,hi)};quick(0,a.length-1)
  } else if(kind==='heap'){
    const sift=(root,end)=>{while(root*2+1<end){let child=root*2+1;if(child+1<end&&a[child]<a[child+1])child++;snapshot([root,child],Array.from({length:a.length-end},(_,i)=>a.length-1-i),'Repair max heap');if(a[root]>=a[child])return;[a[root],a[child]]=[a[child],a[root]];snapshot([root,child],[],'Lift larger child');root=child}};
    for(let root=Math.floor(a.length/2)-1;root>=0;root--)sift(root,a.length);
    for(let end=a.length-1;end>0;end--){[a[0],a[end]]=[a[end],a[0]];snapshot([0,end],Array.from({length:a.length-end},(_,i)=>end+i),'Extract heap maximum');sift(0,end)}
  } else if(kind==='shell'){
    for(let gap=Math.floor(a.length/2);gap>0;gap=Math.floor(gap/2)){for(let i=gap;i<a.length;i++){const current=a[i];let j=i;while(j>=gap&&a[j-gap]>current){a[j]=a[j-gap];snapshot([j-gap,j],[],'Gap comparison',{gap});j-=gap}a[j]=current;snapshot([j,i],[],'Insert within gap',{gap})}}
  } else if(kind==='counting'){
    const max=Math.max(...a),counts=Array(max+1).fill(0);a.forEach((value,i)=>{counts[value]++;snapshot([i],[],'Count each integer',{counts,read:i})});let out=0;counts.forEach((count,value)=>{for(let c=0;c<count;c++){a[out]=value;snapshot([out],Array.from({length:out+1},(_,i)=>i),'Emit values from counts',{counts,value});out++}})
  } else if(kind==='radix'){
    const max=Math.max(...a);for(let place=1;Math.floor(max/place)>0;place*=10){const buckets=Array.from({length:10},()=>[]);a.forEach((value,i)=>{const digit=Math.floor(value/place)%10;buckets[digit].push(value);snapshot([i],[],'Distribute by current digit',{place,digit,buckets})});const joined=buckets.flat();joined.forEach((value,i)=>{a[i]=value;snapshot([i],Array.from({length:i+1},(_,j)=>j),'Collect digit buckets',{place,buckets})})}
  } else if(kind==='bucket'){
    const bucketCount=5,max=Math.max(...a),buckets=Array.from({length:bucketCount},()=>[]);a.forEach((value,i)=>{const bucket=Math.min(bucketCount-1,Math.floor(value/(max+1)*bucketCount));buckets[bucket].push(value);snapshot([i],[],'Scatter into value ranges',{bucket,buckets})});buckets.forEach((bucket)=>bucket.sort((x,y)=>x-y));let out=0;buckets.forEach((bucket,index)=>bucket.forEach((value)=>{a[out]=value;snapshot([out],Array.from({length:out+1},(_,i)=>i),'Gather sorted buckets',{bucket:index,buckets});out++}))
  }
  snapshot([],Array.from({length:a.length},(_,i)=>i),'Sorted');
  return states;
}

function drawDistributionMeta(state,w) {
  const meta=state.meta||{};
  let labels=null, valuesList=null, active=-1;
  if(meta.buckets){labels=meta.buckets.map((_,i)=>String(i));valuesList=meta.buckets.map((bucket)=>bucket.length);active=meta.digit??meta.bucket??-1}
  else if(meta.counts){const entries=meta.counts.map((count,value)=>({value,count})).filter((entry)=>entry.count);labels=entries.map((entry)=>String(entry.value));valuesList=entries.map((entry)=>entry.count);active=labels.indexOf(String(meta.value))}
  if(!labels||!labels.length)return 90;
  const shown=labels.slice(0,12),cell=Math.min(52,(w-100)/shown.length),start=(w-cell*shown.length)/2;
  shown.forEach((labelValue,i)=>{const x=start+i*cell;ctx.fillStyle=i===active?'rgba(255,191,105,.2)':'rgba(122,162,255,.1)';ctx.strokeStyle=i===active?palette.warm:palette.line;roundRect(x,60,cell-5,43,7);ctx.fill();ctx.stroke();text(labelValue,x+(cell-5)/2,78,10,palette.muted,'center');text(valuesList[i],x+(cell-5)/2,96,12,palette.text,'center')});
  return 120;
}

function drawSorting(w,h,kind){
  clear(w,h);
  const trace=buildSortTrace(kind,values.items),step=Math.min(trace.length-1,Math.floor(phase*(trace.length-1))),state=trace[step];
  const top=drawDistributionMeta(state,w),a=state.array,max=Math.max(...a),left=48,right=30,gap=Math.max(3,Math.min(8,(w-left-right)/a.length*.12));
  const barWidth=(w-left-right-gap*(a.length-1))/a.length,base=h-58,available=base-top-18;
  a.forEach((value,i)=>{
    const height=value/max*available,x=left+i*(barWidth+gap),y=base-height;
    const active=state.active.includes(i),settled=state.settled.includes(i);
    ctx.fillStyle=active?palette.warm:settled?palette.teal:palette.blue;
    ctx.globalAlpha=active||settled?1:.72;roundRect(x,y,barWidth,height,Math.min(6,barWidth/3));ctx.fill();ctx.globalAlpha=1;
    if(a.length<=14&&barWidth>24)text(value,x+barWidth/2,base+19,10,palette.muted,'center')
  });
  ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left-8,base);ctx.lineTo(w-right+8,base);ctx.stroke();
  text(state.note,w/2,34,15,state.note==='Sorted'?palette.teal:palette.text,'center');
  const detail=state.meta.gap?`gap ${state.meta.gap}`:state.meta.place?`${state.meta.place}s digit`:state.meta.pivot!==undefined?`pivot index ${state.meta.pivot}`:'';
  text(`${step} / ${trace.length-1} operations${detail?` · ${detail}`:''}`,w/2,h-22,12,palette.muted,'center')
}

function drawLinear(w,h){clear(w,h);axes(w,h);const n=22, slope=values.slope, noise=values.noise;let pts=[];for(let i=0;i<n;i++){const x=85+i*(w-140)/(n-1), base=h-80-(i/(n-1))*(h-180)*(.55+slope*.14), y=base+(seeded(i)-.5)*noise*2;pts.push([x,y]);point(x,y,palette.blue)}ctx.strokeStyle=palette.teal;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(80,h-80);ctx.lineTo(w-45,h-80-(h-180)*(.55+slope*.14)*phase);ctx.stroke();pts.forEach(([x,y],i)=>{const py=h-80-((x-85)/(w-140))*(h-180)*(.55+slope*.14)*phase;ctx.strokeStyle='rgba(255,123,139,.45)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,py);ctx.stroke()});text('observations',w-160,45,13,palette.blue);text('best-fit line',w-160,67,13,palette.teal)}
function drawLogistic(w,h){
  clear(w,h);axes(w,h);const targetK=values.steepness/38,k=targetK*ease(phase),threshold=values.threshold/100;
  for(let i=0;i<28;i++){const x=90+i*(w-155)/27,targetP=1/(1+Math.exp(-targetK*(i-13.5))),cls=seeded(i+8)<targetP;point(x,cls?h-105:h-260,cls?palette.teal:palette.red,6)}
  ctx.strokeStyle=palette.warm;ctx.lineWidth=5;ctx.beginPath();for(let x=75;x<w-35;x+=3){const z=(x-w/2)*k/12,y=h-65-(1/(1+Math.exp(-z)))*(h-150);x===75?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();
  const ty=h-65-threshold*(h-150);ctx.setLineDash([7,6]);ctx.strokeStyle=palette.muted;ctx.beginPath();ctx.moveTo(65,ty);ctx.lineTo(65+(w-95)*ease(phase),ty);ctx.stroke();ctx.setLineDash([]);text(`decision threshold ${threshold.toFixed(2)}`,w-44,ty-9,12,palette.muted,'right')
}
function drawTree(w,h){
  clear(w,h);const depth=values.depth,progress=ease(phase),visibleDepth=Math.min(depth,Math.ceil(depth*progress));
  function node(x,y,labelText,color,width=92){ctx.fillStyle=color;ctx.strokeStyle='rgba(239,246,255,.55)';ctx.lineWidth=1.5;roundRect(x-width/2,y-18,width,36,9);ctx.fill();ctx.stroke();text(labelText,x,y+4,width<48?9:11,'#07111f','center')}
  function edge(x1,y1,x2,y2){ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x1,y1+18);ctx.lineTo(x2,y2-18);ctx.stroke()}
  node(w/2,58,'income > 50k?',palette.blue,112);let levels=[[w/2,58]];
  for(let d=1;d<=visibleDepth;d++){const count=2**d,y=58+d*(h-126)/depth,next=[],nodeWidth=Math.max(28,Math.min(86,w/count-10));for(let i=0;i<count;i++){const x=(i+.5)*w/count,p=levels[d-1][Math.floor(i/2)];edge(p[0],p[1],x,y);const leaf=d===depth,labelText=leaf?(nodeWidth<52?(i%2?'A':'B'):(i%2?'approve':'review')):(nodeWidth<52?`S${d}`:`split ${d}.${i+1}`);node(x,y,labelText,leaf?(i%2?palette.teal:palette.warm):palette.blue,nodeWidth);next.push([x,y])}levels.push(next)}
  text(`${visibleDepth} of ${depth} decision levels grown`,w/2,h-26,13,visibleDepth===depth?palette.teal:palette.muted,'center')
}
function drawForest(w,h){
  clear(w,h);
  const n=values.trees,cols=Math.min(n,7),rows=Math.ceil(n/cols),rowHeight=rows>1?Math.min(125,(h-175)/(rows-1)):125;
  const visible=Math.floor(n*ease(phase));
  for(let i=0;i<n;i++){
    const row=Math.floor(i/cols),col=i%cols,x=55+col*(w-110)/(cols-1||1),y=76+row*rowHeight,trained=i<visible;
    ctx.globalAlpha=trained?1:.16;ctx.strokeStyle=trained?palette.line:'rgba(159,176,197,.24)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+10);ctx.lineTo(x-18,y+40);ctx.moveTo(x,y+10);ctx.lineTo(x+18,y+40);ctx.stroke();
    point(x,y,trained?palette.blue:palette.muted,10);point(x-18,y+44,trained?(i%3?palette.teal:palette.red):palette.muted,7);point(x+18,y+44,trained?(i%2?palette.teal:palette.red):palette.muted,7);ctx.globalAlpha=1
  }
  const votes=Math.round(visible*.67),barWidth=(w-130)*(visible/n);
  ctx.fillStyle='rgba(159,176,197,.1)';roundRect(65,h-104,w-130,48,12);ctx.fill();
  if(barWidth){ctx.fillStyle='rgba(98,214,197,.2)';roundRect(65,h-104,barWidth,48,12);ctx.fill()}
  text(visible?`${votes} of ${visible} trained trees vote for class A`:'Bootstrap samples are ready',w/2,h-74,17,visible?palette.teal:palette.muted,'center')
}
function drawKNN(w,h){
  clear(w,h);axes(w,h);const query=[w*.56,h*.48],pts=[];
  for(let i=0;i<24;i++){const cls=i<12,cx=cls?w*.32:w*.72,cy=cls?h*.62:h*.35,x=cx+(seeded(i)-.5)*w*.26,y=cy+(seeded(i+50)-.5)*h*.32;pts.push({x,y,cls,d:Math.hypot(x-query[0],y-query[1])})}
  pts.sort((a,b)=>a.d-b.d);const k=Math.max(1,values.neighbors),chosen=Math.min(k,Math.floor((k+1)*ease(phase))),radius=pts[k-1].d*ease(phase);
  pts.forEach((p,i)=>{ctx.globalAlpha=i<chosen?1:.58;point(p.x,p.y,p.cls?palette.teal:palette.red,i<chosen?7:5);ctx.globalAlpha=1;if(i<chosen){ctx.strokeStyle='rgba(255,191,105,.34)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(query[0],query[1]);ctx.lineTo(p.x,p.y);ctx.stroke()}});
  if(radius){ctx.strokeStyle=palette.warm;ctx.setLineDash([8,6]);ctx.lineWidth=3;ctx.beginPath();ctx.arc(query[0],query[1],radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
  point(query[0],query[1],palette.warm,10);const a=pts.slice(0,chosen).filter(p=>p.cls).length;
  text(chosen?`neighbor vote ${a} teal · ${chosen-a} coral`:'query point',query[0],Math.max(55,query[1]-radius-14),14,palette.text,'center')
}
function drawSVM(w,h){
  clear(w,h);axes(w,h);const progress=ease(phase),support=[];
  for(let i=0;i<24;i++){const cls=i<12,x=95+(i%12)*(w-190)/11,y=cls?h*.68-(i%4)*18:h*.32+(i%4)*18;point(x,y,cls?palette.teal:palette.red,6);if(i%4===0||i%4===3)support.push([x,y])}
  const m=values.margin/100*(h/2)*progress;ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.28);
  ctx.fillStyle='rgba(122,162,255,.07)';ctx.fillRect(-w*.42,-m,w*.84,m*2);
  ctx.strokeStyle=palette.text;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-w*.42*progress,0);ctx.lineTo(w*.42*progress,0);ctx.stroke();
  ctx.setLineDash([8,7]);ctx.strokeStyle=palette.muted;[-m,m].forEach(y=>{ctx.beginPath();ctx.moveTo(-w*.42*progress,y);ctx.lineTo(w*.42*progress,y);ctx.stroke()});ctx.restore();
  if(phase>.55)support.forEach(([x,y])=>{ctx.strokeStyle=palette.warm;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.stroke()});
  text(phase>.55?'support vectors define the widest boundary':'searching for a separating boundary',w/2,54,14,palette.text,'center')
}
function drawKMeans(w,h){clear(w,h);axes(w,h);const k=values.clusters, colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];const centers=[];for(let c=0;c<k;c++)centers.push([100+(c+.5)*(w-170)/k,110+(c%2)*(h-230)]);for(let i=0;i<40;i++){const c=i%k, progress=values.iteration/8*phase,tx=centers[c][0],ty=centers[c][1],sx=80+seeded(i)* (w-150),sy=70+seeded(i+90)*(h-150),x=sx+(tx+(seeded(i+3)-.5)*120-sx)*progress,y=sy+(ty+(seeded(i+9)-.5)*105-sy)*progress;point(x,y,colors[c],5)}centers.forEach((c,i)=>{text('×',c[0],c[1]+10,32,colors[i],'center')});text('assignment and centroid update',w/2,40,15,palette.text,'center')}
function drawPCA(w,h){clear(w,h);axes(w,h);const angle=-.52, proj=values.projection/100;ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);for(let i=0;i<30;i++){const x=(seeded(i)-.5)*w*.62,y=(seeded(i+30)-.5)*h*.13;point(x,y,palette.blue,5)}ctx.restore();ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);ctx.strokeStyle=palette.teal;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-w*.38,0);ctx.lineTo(w*.38*phase,0);ctx.stroke();ctx.strokeStyle=palette.warm;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-h*.24*phase);ctx.lineTo(0,h*.24*phase);ctx.stroke();ctx.restore();ctx.fillStyle='rgba(98,214,197,.08)';ctx.fillRect(65,h-75,(w-100)*proj*phase,18);text(`variance retained ${Math.round(values.projection*phase)}%`,70,h-88)}
function drawBoosting(w,h){clear(w,h);axes(w,h);const rounds=Math.max(1,values.rounds), lr=values.learningRate/100;const pts=[];for(let i=0;i<20;i++){const x=85+i*(w-145)/19,y=h-95-(Math.sin(i*.55)*.24+.45+i*.014)*(h-180)+(seeded(i)-.5)*35;pts.push([x,y]);point(x,y,palette.blue,5)}const effectiveRounds=Math.min(rounds, Math.floor(rounds*phase));for(let r=0;r<effectiveRounds;r++){ctx.strokeStyle=`rgba(255,191,105,${.18+.65*(r+1)/rounds})`;ctx.lineWidth=2+r*.5;ctx.beginPath();pts.forEach(([x,y],i)=>{const pred=h-95-(.42+i*.016+Math.sin(i*.5)*(r/rounds)*.20*lr*phase)*(h-180);i?ctx.lineTo(x,pred):ctx.moveTo(x,pred)});ctx.stroke()}text(`${rounds} sequential learners`,w/2,42,16,palette.warm,'center')}
function drawNeural(w,h){
  clear(w,h);const layers=[[.14,[.36,.64]],[.42,[.22,.5,.78]],[.7,[.28,.5,.72]],[.9,[.5]]],inputs=[values.inputA/100,values.inputB/100],stage=ease(phase)*(layers.length-1);
  const activations=layers.map((layer,li)=>layer[1].map((_,i)=>li===0?inputs[i]:.25+.72*Math.abs(Math.sin((li+1)*(i+1)+inputs[0]*2+inputs[1]*1.3))));
  layers.forEach((layer,li)=>{
    const layerProgress=li===0?1:Math.max(0,Math.min(1,stage-li+1));
    if(li){
      const prev=layers[li-1],connectionProgress=Math.max(0,Math.min(1,stage-li+1));
      prev[1].forEach((py,pi)=>layer[1].forEach((y,yi)=>{
        const strength=.12+.32*Math.abs(Math.sin((pi+1)*(yi+2)+li));
        ctx.strokeStyle=`rgba(127,168,255,${.05+strength*connectionProgress})`;ctx.lineWidth=1+strength*2;ctx.beginPath();ctx.moveTo(prev[0]*w,py*h);ctx.lineTo(layer[0]*w,y*h);ctx.stroke();
        if(connectionProgress>0&&connectionProgress<1&&pi===yi%prev[1].length){const pulseX=(prev[0]+(layer[0]-prev[0])*connectionProgress)*w,pulseY=(py+(y-py)*connectionProgress)*h;point(pulseX,pulseY,palette.warm,4)}
      }))
    }
    layer[1].forEach((y,i)=>{
      const activation=activations[li][i]*layerProgress;
      ctx.fillStyle=`rgba(110,231,210,${.12+.82*activation})`;ctx.strokeStyle=li<=Math.ceil(stage)?palette.text:palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.arc(layer[0]*w,y*h,17,0,Math.PI*2);ctx.fill();ctx.stroke();
      text(layerProgress?activation.toFixed(2):'—',layer[0]*w,y*h+4,9,layerProgress?palette.text:palette.muted,'center')
    })
  });
  const activeLayer=Math.min(layers.length-1,Math.floor(stage+.001));
  text('input',w*.14,51,13,activeLayer===0?palette.warm:palette.muted,'center');text('hidden 1',w*.42,51,13,activeLayer===1?palette.warm:palette.muted,'center');text('hidden 2',w*.7,51,13,activeLayer===2?palette.warm:palette.muted,'center');text('output',w*.9,51,13,activeLayer===3?palette.warm:palette.muted,'center');
  text(activeLayer===3&&phase>.95?'forward pass complete':`propagating through layer ${activeLayer+1}`,w/2,h-30,13,activeLayer===3?palette.teal:palette.text,'center')
}
function drawNaiveBayes(w,h){clear(w,h);axes(w,h);const n=20, smooth=values.smooth/10;const classColors=[palette.red,palette.teal];const pts=[];for(let i=0;i<n;i++){const cls=i<n/2?0:1, x=95+(i%10)*(w-190)/9, y=cls?h*.45:h*.75;pts.push({x,y,cls});point(x,y,classColors[cls],6)}const gauss=[];for(let c=0;c<2;c++){const classPts=pts.filter(p=>p.cls===c);const meanX=classPts.reduce((s,p)=>s+p.x,0)/classPts.length;gauss.push({mean:meanX,sd:(w-170)/15+smooth*18,color:classColors[c]})}ctx.lineWidth=3;gauss.forEach(g=>{ctx.strokeStyle=g.color;ctx.beginPath();for(let x=75;x<w-35;x+=2){const z=(x-g.mean)/g.sd,y=h-80-Math.exp(-z*z/2)*(h-150)*0.35*phase;x===75?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()});text(`Gaussian likelihood, smoothing=${values.smooth}`,w/2,45,15,palette.text,'center')}
function drawDBSCAN(w,h){
  clear(w,h);axes(w,h);
  const eps=values.eps/100*(w/5), minPts=values.minPts, colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];
  const pts=[];
  for(let i=0;i<35;i++){const x=80+seeded(i)*(w-160), y=80+seeded(i+77)*(h-160);pts.push({x,y,cluster:null,visited:false,core:false,order:Infinity})}
  for(let i=0;i<pts.length;i++){const p=pts[i];p.neighbors=pts.filter(q=>Math.hypot(p.x-q.x,p.y-q.y)<eps).length;p.core=p.neighbors>=minPts}
  let clusterId=0,visitOrder=0;
  for(let i=0;i<pts.length;i++){
    if(pts[i].visited||!pts[i].core)continue;
    const cluster=[i];pts[i].cluster=clusterId;pts[i].visited=true;pts[i].order=visitOrder++;
    for(let j=0;j<cluster.length;j++){
      const idx=cluster[j];
      if(!pts[idx].core)continue;
      pts.filter(q=>!q.visited&&Math.hypot(pts[idx].x-q.x,pts[idx].y-q.y)<eps).forEach(q=>{q.cluster=clusterId;q.visited=true;q.order=visitOrder++;cluster.push(pts.indexOf(q))})
    }
    clusterId++
  }
  pts.filter(p=>!p.visited).forEach(p=>{p.order=visitOrder++});
  const revealed=Math.floor(pts.length*ease(phase)),active=pts.find(p=>p.order===Math.max(0,revealed-1));
  const noiseCount=pts.filter(p=>p.cluster===null).length;
  pts.forEach(p=>{
    const discovered=p.order<revealed,isNoise=p.cluster===null;
    ctx.globalAlpha=discovered?1:.28;point(p.x,p.y,discovered?(isNoise?palette.muted:colors[p.cluster%colors.length]):palette.muted,p.core&&discovered?7:5);ctx.globalAlpha=1;
    if(p.core&&discovered){ctx.strokeStyle='rgba(239,246,255,.38)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,10,0,Math.PI*2);ctx.stroke()}
  });
  if(active&&phase<1){ctx.strokeStyle='rgba(255,191,105,.62)';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(active.x,active.y,eps,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
  text(phase<1?`expanding density neighborhoods · ${revealed}/${pts.length}`:`${clusterId} clusters · ${noiseCount} noise points`,w/2,52,14,phase<1?palette.text:palette.teal,'center')
}
function drawHierarchical(w,h){
  clear(w,h);
  const n=12, linkage=values.linkage,colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];
  const source=Array.from({length:n},(_,i)=>({x:seeded(i)*10,y:seeded(i+33)*10}));
  function linkDistance(c1,c2){
    let best=linkage===1?0:Infinity, sum=0, count=0;
    for(const pi of c1.members){
      for(const qi of c2.members){
        const p=source[pi],q=source[qi];
        const d=Math.hypot(p.x-q.x,p.y-q.y);
        if(linkage===0&&d<best)best=d;
        if(linkage===1&&d>best)best=d;
        sum+=d;count++;
      }
    }
    return linkage===2?sum/count:best;
  }
  const left=58,right=35,bottom=h-58,top=68,leafGap=(w-left-right)/(n-1),merges=[];
  let active=source.map((_,i)=>({members:[i],x:left+i*leafGap,height:0,leaf:true}));
  while(active.length>1){
    let minDist=Infinity, idx1=0, idx2=1;
    for(let i=0;i<active.length;i++){
      for(let j=i+1;j<active.length;j++){
        const d=linkDistance(active[i],active[j]);
        if(d<minDist){minDist=d;idx1=i;idx2=j}
      }
    }
    const c1=active[idx1],c2=active[idx2],node={members:[...c1.members,...c2.members],x:(c1.x*c1.members.length+c2.x*c2.members.length)/(c1.members.length+c2.members.length),height:minDist,left:c1,right:c2,order:merges.length};
    merges.push(node);active.splice(idx2,1);active.splice(idx1,1);active.push(node)
  }
  const maxHeight=Math.max(...merges.map(m=>m.height)),visible=Math.floor(merges.length*ease(phase));
  const yFor=node=>node.leaf?bottom:bottom-(node.height/maxHeight)*(bottom-top);
  source.forEach((_,i)=>{point(left+i*leafGap,bottom,palette.blue,5);text(String(i+1),left+i*leafGap,bottom+22,10,palette.muted,'center')});
  merges.forEach((node,index)=>{
    if(index>=visible)return;const y=yFor(node),ly=yFor(node.left),ry=yFor(node.right),color=colors[index%colors.length];
    ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(node.left.x,ly);ctx.lineTo(node.left.x,y);ctx.lineTo(node.right.x,y);ctx.lineTo(node.right.x,ry);ctx.stroke();point(node.x,y,color,4)
  });
  if(visible<merges.length&&visible>0){
    const next=merges[visible];ctx.strokeStyle='rgba(255,191,105,.7)';ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(next.left.x,yFor(next.left));ctx.lineTo(next.right.x,yFor(next.right));ctx.stroke();ctx.setLineDash([])
  }
  text(visible===merges.length?`complete dendrogram · ${LINKAGE_NAMES[linkage]} linkage`:`merge ${visible} of ${merges.length} · ${LINKAGE_NAMES[linkage]} linkage`,w/2,48,14,visible===merges.length?palette.teal:palette.text,'center')
}

function drawBackprop(w,h){
  clear(w,h);
  const layers=[
    {x:.12,nodes:[.38,.62],label:'input'},
    {x:.39,nodes:[.25,.5,.75],label:'hidden 1'},
    {x:.67,nodes:[.32,.68],label:'hidden 2'},
    {x:.88,nodes:[.5],label:'loss'}
  ];
  const progress=ease(phase),forward=Math.min(1,progress/.48),backward=Math.max(0,(progress-.48)/.52);
  const training=Math.min(1,values.epochs/70)*(values.learningRate/100);
  layers.slice(1).forEach((layer,layerIndex)=>{
    const previous=layers[layerIndex];
    previous.nodes.forEach((from,fromIndex)=>layer.nodes.forEach((to,toIndex)=>{
      const strength=.25+.65*seeded(layerIndex*20+fromIndex*5+toIndex);
      ctx.strokeStyle=palette.line;ctx.globalAlpha=.35;ctx.lineWidth=1+strength;ctx.beginPath();
      ctx.moveTo(previous.x*w,from*h);ctx.lineTo(layer.x*w,to*h);ctx.stroke();ctx.globalAlpha=1;
      const forwardStage=Math.max(0,Math.min(1,forward*(layers.length-1)-layerIndex));
      if(forwardStage>0&&forwardStage<1&&fromIndex===toIndex%previous.nodes.length){
        point((previous.x+(layer.x-previous.x)*forwardStage)*w,(from+(to-from)*forwardStage)*h,palette.blue,4)
      }
      const backwardStage=Math.max(0,Math.min(1,backward*(layers.length-1)-(layers.length-2-layerIndex)));
      if(backwardStage>0){
        ctx.strokeStyle=palette.warm;ctx.globalAlpha=.12+.65*backwardStage*strength;ctx.lineWidth=1+3*strength;
        ctx.beginPath();ctx.moveTo(layer.x*w,to*h);ctx.lineTo(previous.x*w,from*h);ctx.stroke();ctx.globalAlpha=1
      }
    }))
  });
  layers.forEach((layer,layerIndex)=>{
    layer.nodes.forEach((y,nodeIndex)=>{
      const reached=layerIndex/(layers.length-1)<=forward+.05;
      ctx.fillStyle=reached?`${palette.blue}35`:palette.tokenBg;ctx.strokeStyle=backward>0&&layerIndex<3?palette.warm:palette.line;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(layer.x*w,y*h,17,0,Math.PI*2);ctx.fill();ctx.stroke();
      if(layerIndex===3)text((1-backward*.72*training).toFixed(2),layer.x*w,y*h+4,10,palette.text,'center')
    });
    text(layer.label,layer.x*w,58,12,layerIndex===3?palette.warm:palette.muted,'center')
  });
  const stage=progress<.48?'forward pass: calculate prediction':backward<.98?'backward pass: distribute error gradients':'weights updated for the next example';
  text(stage,w/2,h-44,14,backward>.98?palette.teal:palette.text,'center');
  mathText(`η = ${(values.learningRate/100).toFixed(2)} · ${values.epochs} epochs`,w/2,h-22,11,palette.muted,'center')
}

function drawTSNE(w,h){
  clear(w,h);
  const progress=ease(phase),count=48;
  const centers=[[.27,.34],[.7,.31],[.53,.7]];
  const colors=[palette.teal,palette.blue,palette.warm];
  const spread=.055+values.perplexity/900;
  const positions=[];
  for(let i=0;i<count;i++){
    const cluster=i%3,startX=.1+seeded(i*3)*(w*.8),startY=.16+seeded(i*3+1)*(h*.68);
    const angle=seeded(i*3+2)*Math.PI*2,radius=(.25+.75*seeded(i+80))*spread*Math.min(w,h);
    const targetX=centers[cluster][0]*w+Math.cos(angle)*radius,targetY=centers[cluster][1]*h+Math.sin(angle)*radius;
    positions.push({x:startX+(targetX-startX)*progress,y:startY+(targetY-startY)*progress,cluster})
  }
  if(progress>.12){
    ctx.lineWidth=1;
    positions.forEach((p,i)=>positions.slice(i+1).forEach((q,j)=>{
      if(p.cluster!==q.cluster||Math.hypot(p.x-q.x,p.y-q.y)>Math.min(w,h)*.12)return;
      ctx.strokeStyle=colors[p.cluster];ctx.globalAlpha=.04+.12*progress;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()
    }));
    ctx.globalAlpha=1
  }
  positions.forEach((p,i)=>{ctx.globalAlpha=.45+.55*progress;point(p.x,p.y,colors[p.cluster],i%8===0?7:5)});ctx.globalAlpha=1;
  text(progress<.18?'high-dimensional neighbors begin mixed':progress<.92?'optimizing local neighbor probabilities':'2D neighborhood map complete',w/2,50,14,progress>.92?palette.teal:palette.text,'center');
  text(`${Math.round(phase*values.iterations)} / ${values.iterations} steps · perplexity ${values.perplexity}`,w/2,h-26,11,palette.muted,'center')
}

function drawCausalAttention(w,h){
  clear(w,h);
  const tokens=['The','model','learns','one','token','next'],n=tokens.length,focus=values.focusToken,progress=ease(phase);
  const size=Math.min(48,(w-110)/n,(h-165)/n),left=(w-size*n)/2,top=82;
  text('keys →',left+size*n/2,56,12,palette.muted,'center');
  for(let column=0;column<n;column++)text(String(column+1),left+column*size+size/2,top-10,10,palette.muted,'center');
  for(let row=0;row<n;row++){
    text(String(row+1),left-16,top+row*size+size*.62,10,palette.muted,'center');
    for(let column=0;column<n;column++){
      const x=left+column*size,y=top+row*size,allowed=column<=row,active=row===focus,revealed=column/n<=progress;
      ctx.fillStyle=!allowed?'rgba(255,123,139,.11)':active&&revealed?`${palette.teal}${column===focus?'62':'32'}`:palette.tokenBg;
      ctx.strokeStyle=active?palette.teal:palette.line;ctx.lineWidth=active?1.5:1;ctx.fillRect(x+2,y+2,size-4,size-4);ctx.strokeRect(x+2,y+2,size-4,size-4);
      if(!allowed)text('×',x+size/2,y+size*.64,13,palette.red,'center');
      else if(active&&revealed)text((1/(focus-column+2)).toFixed(2),x+size/2,y+size*.62,9,palette.text,'center')
    }
  }
  const tokenY=top+n*size+22,tokenGap=5,tokenWidth=Math.min(82,(w-40-tokenGap*(n-1))/n);
  let tokenX=(w-(tokenWidth*n+tokenGap*(n-1)))/2;
  tokens.forEach((token,index)=>{tokenBox(token,tokenX,tokenY,tokenWidth,index===focus?palette.teal:palette.blue,index===focus);tokenX+=tokenWidth+tokenGap});
  text(`token ${focus+1} can attend to ${focus+1} position${focus?'s':''}; future positions stay masked`,w/2,h-24,12,palette.text,'center')
}

function drawKVCache(w,h){
  clear(w,h);
  const length=values.sequenceLength,progress=ease(phase),revealed=Math.max(1,Math.min(length,Math.ceil(progress*length)));
  const compact=h<400,left=Math.max(compact?44:58,w*.12),right=compact?14:28,gap=compact?3:6;
  const cellWidth=(w-left-right-gap*(length-1))/length,cellHeight=Math.min(compact?26:48,h*(compact?.075:.1));
  const firstRow=compact?52:86,rowStride=cellHeight+(compact?12:34);
  const tokens=['Once','upon','a','time','the','model','wrote','…'];
  text('new tokens arrive one at a time',w/2,compact?30:48,compact?11:14,palette.text,'center');
  ['Tokens','K cache','V cache'].forEach((label,row)=>{
    const y=firstRow+row*rowStride;
    text(label,left-7,y+cellHeight*.65,compact?8:11,row?palette.muted:palette.text,'right');
    for(let i=0;i<length;i++){
      const filled=i<revealed,current=i===revealed-1,x=left+i*(cellWidth+gap);
      ctx.fillStyle=filled?(row===0?`${palette.blue}${current?'55':'28'}`:row===1?`${palette.teal}${current?'55':'25'}`:`${palette.warm}${current?'55':'25'}`):palette.tokenBg;
      ctx.strokeStyle=current?palette.text:palette.line;ctx.lineWidth=current?2:1;roundRect(x,y,cellWidth,cellHeight,8);ctx.fill();ctx.stroke();
      const labelText=row===0?(filled?tokens[i]:'—'):(filled?`${row===1?'K':'V'}${i+1}`:'');
      text(labelText,x+cellWidth/2,y+cellHeight*.64,Math.max(7,Math.min(compact?9:11,cellWidth/7)),filled?palette.text:palette.muted,'center')
    }
  });
  const comparisonY=firstRow+3*rowStride+(compact?4:14),maxBar=w-left-right,barHeight=compact?10:18,barGap=compact?17:29;
  if(!compact)text('relative work per generated token',left,comparisonY-12,11,palette.muted);
  ctx.fillStyle='rgba(255,123,139,.22)';roundRect(left,comparisonY,maxBar,barHeight,barHeight/2);ctx.fill();
  ctx.fillStyle=palette.red;roundRect(left,comparisonY,maxBar*(revealed/length),barHeight,barHeight/2);ctx.fill();
  if(!compact)text(`without cache: recompute ${revealed} token${revealed>1?'s':''}`,left+9,comparisonY+13,9,palette.text);
  ctx.fillStyle='rgba(98,214,197,.2)';roundRect(left,comparisonY+barGap,maxBar,barHeight,barHeight/2);ctx.fill();
  ctx.fillStyle=palette.teal;roundRect(left,comparisonY+barGap,maxBar/length,barHeight,barHeight/2);ctx.fill();
  if(!compact)text('with cache: project only the newest token',left+9,comparisonY+barGap+13,9,palette.text);
  text(revealed===length?'cache ready for the next decoding step':`cached ${revealed} of ${length} positions`,w/2,h-(compact?10:24),compact?9:12,revealed===length?palette.teal:palette.text,'center')
}

init();
