const MATH_NOTATION = Object.freeze({
  "Linear Regression": {
    "expression": "ŷᵢ = β₀ + β₁ xᵢ",
    "explanation": "ŷᵢ is the prediction for input xᵢ; β₀ is the intercept and β₁ is the slope."
  },
  "Logistic Regression": {
    "expression": "P(y = 1 | x) = σ(z),   z = wᵀx + b",
    "explanation": "σ(z) = 1 / (1 + e⁻ᶻ) is the sigmoid; w contains the feature weights and b is the bias."
  },
  "Decision Tree": {
    "expression": "s* = arg maxₛ ΔI(s)",
    "explanation": "s ranges over candidate splits; ΔI(s) is the reduction in impurity, and s* is the selected split."
  },
  "Random Forest": {
    "expression": "ŷ(x) = Aggregate({Tᵦ(x)}ᵦ₌₁ᴮ)",
    "explanation": "Tᵦ is tree b and B is the number of trees; Aggregate is a majority vote for classification or a mean for regression."
  },
  "K-Nearest Neighbors": {
    "expression": "ŷ(x) = Aggregate({yᵢ : i ∈ Nₖ(x)})",
    "explanation": "Nₖ(x) is the set of k nearest training examples; Aggregate is a vote for classification or a mean for regression."
  },
  "Support Vector Machine": {
    "expression": "margin = 2 / ‖w‖₂,   yᵢ(wᵀxᵢ + b) ≥ 1",
    "explanation": "w and b define the separating hyperplane; the constraints place every correctly classified training point outside the margin."
  },
  "K-Means Clustering": {
    "expression": "J = ∑ᵢ₌₁ⁿ ‖xᵢ − μ(cᵢ)‖₂²",
    "explanation": "cᵢ is the cluster assigned to point xᵢ, and μ(cᵢ) is that cluster’s centroid."
  },
  "Principal Component Analysis": {
    "expression": "Z = X̃Wₖ",
    "explanation": "X̃ is the centered data matrix; Wₖ contains the top k covariance eigenvectors, and Z is the projection."
  },
  "Gradient Boosting": {
    "expression": "Fₘ(x) = Fₘ₋₁(x) + η hₘ(x)",
    "explanation": "hₘ is the weak learner added at round m, and η is the learning rate controlling its contribution."
  },
  "Neural Networks": {
    "expression": "a⁽ˡ⁾ = σ(W⁽ˡ⁾a⁽ˡ⁻¹⁾ + b⁽ˡ⁾)",
    "explanation": "a⁽ˡ⁾ is the activation at layer l; W⁽ˡ⁾ and b⁽ˡ⁾ are that layer’s weights and biases, and σ is its activation function."
  },
  "Naive Bayes": {
    "expression": "P(y | x₁,…,x_d) ∝ P(y) ∏ⱼ₌₁ᵈ P(xⱼ | y)",
    "explanation": "P(y) is the class prior; each P(xⱼ | y) is a feature likelihood, multiplied under the conditional-independence assumption."
  },
  "DBSCAN": {
    "expression": "Nε(p) = {q : d(p,q) ≤ ε},   |Nε(p)| ≥ minPts",
    "explanation": "Nε(p) is the ε-neighborhood of p; p is a core point when that neighborhood contains at least minPts observations."
  },
  "Hierarchical Clustering": {
    "expression": "d(A,B) = Link({d(a,b) : a ∈ A, b ∈ B})",
    "explanation": "Link is the minimum, maximum, or mean pairwise distance for single, complete, or average linkage respectively."
  },
  "Ridge Regression": {
    "expression": "β̂ = arg minᵦ (‖y − Xβ‖₂² + α‖β‖₂²)",
    "explanation": "The first term is squared prediction error; α controls the L2 penalty that shrinks the coefficient vector β."
  },
  "Gaussian Mixture Model": {
    "expression": "p(x) = ∑ₖ₌₁ᴷ πₖ 𝒩(x | μₖ, Σₖ),   ∑ₖ πₖ = 1",
    "explanation": "πₖ is component k’s mixing weight; μₖ and Σₖ are its mean and covariance, and K is the component count."
  },
  "Isolation Forest": {
    "expression": "s(x,n) = 2⁻ᴱ⁽ʰ⁽ˣ⁾⁾⁄ᶜ⁽ⁿ⁾",
    "explanation": "E(h(x)) is the expected isolation path length for x; c(n) normalizes it for a sample of n observations."
  },
  "Autoencoder": {
    "expression": "x̂ = gφ(fθ(x))",
    "explanation": "fθ is the encoder with parameters θ, gφ is the decoder with parameters φ, and x̂ is the reconstruction of input x."
  },
  "Q-Learning": {
    "expression": "Q(s,a) ← Q(s,a) + α[r + γ maxₐ′ Q(s′,a′) − Q(s,a)]",
    "explanation": "α is the learning rate, γ is the discount factor, r is the reward, and s′ is the next state."
  },
  "Backpropagation": {
    "expression": "∂L/∂W⁽ˡ⁾ = δ⁽ˡ⁾(a⁽ˡ⁻¹⁾)ᵀ",
    "explanation": "L is the loss; δ⁽ˡ⁾ is the error signal at layer l, and a⁽ˡ⁻¹⁾ contains the preceding layer’s activations."
  },
  "t-SNE": {
    "expression": "KL(P ‖ Q) = ∑ᵢ≠ⱼ pᵢⱼ log(pᵢⱼ / qᵢⱼ)",
    "explanation": "pᵢⱼ measures similarity in the original space and qᵢⱼ measures similarity in the two-dimensional embedding."
  },
  "Byte Pair Encoding": {
    "expression": "(a,b)* = arg max₍ₐ,ᵦ₎ count(a,b),   V ← V ∪ {ab}",
    "explanation": "(a,b)* is the most frequent adjacent symbol pair; its merged symbol ab is added to vocabulary V."
  },
  "Token Embeddings": {
    "expression": "xₜ = E[idₜ]",
    "explanation": "E is the learned embedding matrix; idₜ is the token identifier selecting vector xₜ at sequence position t."
  },
  "Positional Encoding": {
    "expression": "PE(pos,2i) = sin(pos / 10000²ⁱ⁄ᵈ);   PE(pos,2i+1) = cos(pos / 10000²ⁱ⁄ᵈ)",
    "explanation": "pos is the token position, i indexes a sine–cosine pair, and d is the model dimension."
  },
  "Scaled Dot-Product Attention": {
    "expression": "Attention(Q,K,V) = softmax(QKᵀ / √dₖ)V",
    "explanation": "Q, K, and V are the query, key, and value matrices; dₖ is the key dimension used to scale the scores."
  },
  "Causal Self-Attention": {
    "expression": "CausalAttention(Q,K,V) = softmax(QKᵀ / √dₖ + M)V",
    "explanation": "Mᵢⱼ is 0 when j ≤ i and −∞ when j > i, preventing each token from attending to future positions."
  },
  "Multi-Head Attention": {
    "expression": "MHA(X) = Concat(head₁,…,headₕ)Wᴼ",
    "explanation": "Each head performs attention with its own learned projections; h is the head count and Wᴼ mixes the concatenated outputs."
  },
  "Transformer Block": {
    "expression": "Y = LN(X + MHA(X));   Z = LN(Y + MLP(Y))",
    "explanation": "MHA is multi-head attention, MLP is the feed-forward network, and LN applies layer normalization after each residual addition."
  },
  "KV Cache": {
    "expression": "K₁:ₜ ← Concat(K₁:ₜ₋₁,Kₜ);   V₁:ₜ ← Concat(V₁:ₜ₋₁,Vₜ)",
    "explanation": "At decoding step t, only the new key Kₜ and value Vₜ are appended; earlier keys and values are reused."
  },
  "Next-Token Sampling": {
    "expression": "pᵢ = exp(zᵢ/T) / ∑ⱼ exp(zⱼ/T)",
    "explanation": "zᵢ is token i’s logit, T is the temperature, and the denominator normalizes probabilities over the vocabulary."
  },
  "Beam Search": {
    "expression": "Bₜ = TopKₖ({(y₁:ₜ, log P(y₁:ₜ))})",
    "explanation": "Bₜ contains the k highest-scoring partial sequences after step t, ranked by cumulative log probability."
  },
  "Bubble Sort": {
    "expression": "Time: Θ(n) best, Θ(n²) average/worst · Space: Θ(1)",
    "explanation": "n is the number of values; the linear best case assumes an early-exit check on an already sorted input."
  },
  "Selection Sort": {
    "expression": "Time: Θ(n²) · Space: Θ(1)",
    "explanation": "Selection sort performs a quadratic number of comparisons regardless of input order and uses constant auxiliary space."
  },
  "Insertion Sort": {
    "expression": "Time: Θ(n) best, Θ(n²) average/worst · Space: Θ(1)",
    "explanation": "n is the input length; the linear best case occurs when the values are already ordered."
  },
  "Merge Sort": {
    "expression": "Time: Θ(n log n) · Space: Θ(n)",
    "explanation": "n is the input length; each merge level processes all n values and the temporary merge storage is linear."
  },
  "Quick Sort": {
    "expression": "Time: Θ(n log n) average, Θ(n²) worst · Stack: Θ(log n) average, Θ(n) worst",
    "explanation": "Balanced pivots give logarithmic recursion depth; consistently extreme pivots produce the quadratic worst case."
  },
  "Heap Sort": {
    "expression": "Time: Θ(n log n) · Space: Θ(1)",
    "explanation": "Building the heap is linear, followed by n logarithmic extractions; the array stores the heap in place."
  },
  "Shell Sort": {
    "expression": "With halving gaps: Θ(n²) worst · Space: Θ(1)",
    "explanation": "The time bound depends on the chosen gap sequence; this lesson uses halving gaps and constant auxiliary space."
  },
  "Counting Sort": {
    "expression": "Time: Θ(n + k) · Auxiliary space: Θ(k)",
    "explanation": "n is the number of values and k is the size of the integer key range represented by the frequency table."
  },
  "Radix Sort": {
    "expression": "Time: Θ(d(n + b)) · Space: Θ(n + b)",
    "explanation": "d is the number of digit positions, n is the item count, and b is the numeric base or bucket count."
  },
  "Bucket Sort": {
    "expression": "Time: Θ(n + k) average, Θ(n²) worst · Space: Θ(n + k)",
    "explanation": "n is the item count and k is the bucket count; the average bound assumes values are distributed fairly evenly."
  }
});
