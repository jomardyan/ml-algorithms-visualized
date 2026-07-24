# Algorithms Visualized

An interactive, dependency-free learning studio that explains 20 machine learning algorithms, 10 LLM mechanisms, and 10 classic sorting algorithms through browser-native graphics.

## Machine learning algorithms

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
14. Ridge Regression
15. Gaussian Mixture Model
16. Isolation Forest
17. Autoencoder
18. Q-Learning
19. Backpropagation
20. t-SNE

## LLM algorithms

1. Byte Pair Encoding
2. Token Embeddings
3. Positional Encoding
4. Scaled Dot-Product Attention
5. Causal Self-Attention
6. Multi-Head Attention
7. Transformer Block
8. KV Cache
9. Next-Token Sampling
10. Beam Search

## Sorting algorithms

1. Bubble Sort
2. Selection Sort
3. Insertion Sort
4. Merge Sort
5. Quick Sort
6. Heap Sort
7. Shell Sort
8. Counting Sort
9. Radix Sort
10. Bucket Sort

## What each visualization shows

Each module separates the algorithm into four practical parts.

- The input data
- The learning or optimization process
- The resulting model structure
- The final prediction, cluster, projection, or activation

Interactive controls let the learner change model parameters, attention settings, decoding temperature, beam width, and array sizes. A shared playback controller supports play, pause, replay, step forward/backward, timeline scrubbing, and four speeds.

Every sorting demo animates the algorithm’s real operation trace, including comparisons, swaps, writes, partitions, heap repairs, gaps, counts, digits, and buckets. LLM demos follow text from tokenization and embeddings through attention, transformer blocks, and decoding.

The explorer includes live search, keyboard navigation, reduced-motion support, responsive layouts, and shareable algorithm routes such as `#llm/scaled-dot-product-attention`. A persistent light/dark theme switcher follows the visitor’s system preference on first use. Compatible browsers expose an in-app install button and cache the application shell for offline launch.

The interface uses the self-hosted Carlito family from Google Fonts. Carlito provides the familiar proportions and readability of Calibri without adding a third-party runtime request.

## Run locally

No package installation is required.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a browser.

You may also open `index.html` directly, although a local web server gives more consistent browser behavior.

## Test

Run the dependency-free source and metadata checks:

```bash
python tests/smoke_test.py
```

On Windows with Microsoft Edge installed, run the full browser audit. It renders all 40 lessons at multiple animation phases, switches and persists the theme, simulates the browser installation prompt, activates the service worker, opens the code dialog, verifies controller placement, and checks desktop and mobile overflow.

```bash
python tests/browser_smoke.py
```

## Deploy

The site is a portable static bundle configured for:

```text
https://algorithms.lolisoft.eu/
```

Create a clean, validated hosting package:

```bash
python scripts/build_hosting_package.py
```

Upload `dist/algorithms.lolisoft.eu-hosting.zip` and extract it directly into the domain's document root, or upload the contents of `dist/algorithms.lolisoft.eu/`. The package excludes repository documentation, tests, generators, editor settings, Git data, and scratch files. It includes `_headers` for compatible static hosts and a generated `.htaccess` with equivalent security headers plus caching, compression, MIME, 404, and directory-index rules for Apache.

Serve the site over HTTPS so installation and offline support are available. The public runtime, PWA, crawler, and discovery files intentionally remain at the website root because browsers and search engines request them through those established URLs. Development code is organized under `scripts/`, `tests/`, and `hosting/`.

## SEO

The repository includes a crawlable documentation hub and one standalone HTML guide for every algorithm. Each comprehensive guide combines prerequisites, learning objectives, a process explanation, professional notation, a from-scratch Python implementation, a practical tutorial with a commonly used library, evaluation guidance, pitfalls, a project checklist, an interactive lesson, and an official software reference. Every page also has a unique title and description, canonical and alternate-language links, Open Graph and Twitter metadata, breadcrumbs, Article JSON-LD with a TechArticle additional type, semantic headings, and contextual internal links. The site includes WebSite/WebApplication/Course JSON-LD, a 1200×630 social preview, install icons, and these discovery files:

All 40 lessons share a reviewed notation catalog in `assets/js/math-notation.js`. Formula cards use a mathematical font stack, semantic `role="math"` markup, responsive wrapping, and a visible explanation of every symbol. Sorting guides distinguish exact Θ bounds from O upper bounds and state their assumptions.

- `sitemap.xml`
- `robots.txt`
- `llms.txt`
- `humans.txt`
- `manifest.webmanifest`
- `browserconfig.xml`
- `404.html`

The canonical URL is kept in `seo.config.json`. When deploying to a custom domain or fork, update every SEO reference and its CSP hash with:

```bash
python scripts/configure_seo.py https://example.com/your-path/
python tests/smoke_test.py
```

`configure_seo.py` regenerates the documentation pages, their structured-data CSP hashes, and the sitemap after a URL change. The practical scikit-learn, PyTorch, Hugging Face, Gymnasium, NumPy, and Python standard-library lessons are maintained in `scripts/tutorial_content.py`. To rebuild documentation after editing the catalog or tutorial content, run:

```bash
python scripts/generate_docs.py
```

After deployment, submit `sitemap.xml` through Google Search Console. The sitemap contains the main application, the documentation hub, and all 40 canonical guide URLs. Interactive fragment routes such as `#llm/kv-cache` remain excluded because search engines treat them as sections of the main page.

## Repository structure

```text
AlgorithmsVisualized/
├── index.html
├── service-worker.js
├── 404.html
├── browserconfig.xml
├── humans.txt
├── llms.txt
├── manifest.webmanifest
├── robots.txt
├── sitemap.xml
├── seo.config.json
├── _headers
├── docs/
│   ├── index.html
│   ├── docs.css
│   ├── ml/
│   ├── llm/
│   └── sorting/
├── README.md
├── CONTRIBUTING.md
├── LICENSE
├── tests/
│   ├── smoke_test.py
│   └── browser_smoke.py
├── scripts/
│   ├── build_hosting_package.py
│   ├── configure_seo.py
│   ├── generate_docs.py
│   └── tutorial_content.py
├── hosting/
│   ├── README.md
│   └── apache/
│       └── .htaccess.template
└── assets/
    ├── css/
    │   └── styles.css
    ├── js/
    │   ├── app.js
    │   ├── math-notation.js
    │   ├── pwa.js
    │   └── theme-init.js
    ├── favicon.svg
    ├── social-card.png
    ├── overview.svg
    ├── fonts/
    │   ├── carlito-latin-400.woff2
    │   ├── carlito-latin-700.woff2
    │   └── OFL-Carlito.txt
    └── prism/
```

## Learning objective

The educational implementations prioritize intuition over library-level performance. The production website itself is dependency-free, responsive, CSP-compatible, and tested in a real browser.

## Technology

- HTML5
- CSS3
- JavaScript
- Canvas 2D API
- SVG

## License

MIT
