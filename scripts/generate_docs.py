"""Generate crawlable algorithm documentation pages and the XML sitemap."""

from __future__ import annotations

import ast
import base64
import hashlib
import html
import json
import re
from dataclasses import dataclass
from pathlib import Path

try:
    from .tutorial_content import PRACTICAL_TUTORIALS
except ImportError:
    from tutorial_content import PRACTICAL_TUTORIALS


ROOT = Path(__file__).resolve().parents[1]
DOCS_ROOT = ROOT / "docs"
APP_PATH = ROOT / "assets" / "js" / "app.js"
MATH_PATH = ROOT / "assets" / "js" / "math-notation.js"
CONFIG_PATH = ROOT / "seo.config.json"

GROUPS = {
    "ml": {
        "label": "Machine Learning",
        "description": "Prediction, clustering, representation learning, neural-network training, and sequential decision-making.",
    },
    "llm": {
        "label": "LLM Algorithms",
        "description": "Tokenization, representation, attention, transformer architecture, caching, and decoding.",
    },
    "sorting": {
        "label": "Sorting Algorithms",
        "description": "Comparison, divide-and-conquer, heap, insertion, and distribution-based sorting strategies.",
    },
}

GROUP_PREREQUISITES = {
    "ml": [
        "Comfort with Python functions, NumPy arrays, and basic descriptive statistics.",
        "A clear distinction between training data, validation data, and untouched test data.",
        "Familiarity with features, targets, preprocessing, and task-appropriate evaluation metrics.",
    ],
    "llm": [
        "Comfort with Python, tensor shapes, matrix multiplication, and probability distributions.",
        "A working understanding of token sequences, embeddings, batches, and attention masks.",
        "Enough memory to run the small tensor example; pretrained-model tutorials may also download model weights.",
    ],
    "sorting": [
        "Comfort with Python lists, loops, functions, comparisons, and index manipulation.",
        "An understanding of input size n, time complexity, auxiliary space, and algorithm stability.",
        "The educational function from this page when running the benchmark tutorial.",
    ],
}

GROUP_CHECKLISTS = {
    "ml": [
        "Define the prediction or discovery objective before selecting the algorithm.",
        "Split data before fitting preprocessing and tune only inside cross-validation.",
        "Record data versions, random seeds, features, hyperparameters, and evaluation metrics.",
        "Compare against a simple baseline and inspect errors by meaningful subgroups.",
        "Monitor input drift and real-world performance after deployment.",
    ],
    "llm": [
        "Write down every tensor shape and mask convention before composing layers.",
        "Test a tiny deterministic case against a simple reference implementation.",
        "Separate training behavior from autoregressive inference and disable dropout for evaluation.",
        "Measure quality, latency, peak memory, and sequence-length scaling together.",
        "Pin model, tokenizer, framework, and generation-configuration versions.",
    ],
    "sorting": [
        "State the supported value types, ordering rule, stability requirement, and mutation behavior.",
        "Test empty, singleton, duplicate-heavy, sorted, reversed, and randomized inputs.",
        "Measure comparisons, writes, auxiliary memory, and elapsed time on relevant distributions.",
        "Validate every result against Python’s trusted sorted() baseline.",
        "Prefer the standard library in production unless a specialized algorithm is required.",
    ],
}


@dataclass(frozen=True)
class Algorithm:
    name: str
    short: str
    group: str
    category: str
    summary: str
    input: str
    process: str
    output: str
    formula: str
    notation: str
    use: str
    python: str

    @property
    def slug(self) -> str:
        return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", self.name.lower()))


def find_matching(source: str, start: int, opening: str, closing: str) -> int:
    depth = 0
    quote: str | None = None
    escaped = False
    for index in range(start, len(source)):
        char = source[index]
        if quote:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote:
                quote = None
            continue
        if char in {"'", '"', "`"}:
            quote = char
        elif char == opening:
            depth += 1
        elif char == closing:
            depth -= 1
            if depth == 0:
                return index
    raise ValueError(f"Unclosed {opening!r} starting at offset {start}")


def object_literals(source: str) -> list[str]:
    objects: list[str] = []
    depth = 0
    start: int | None = None
    quote: str | None = None
    escaped = False
    for index, char in enumerate(source):
        if quote:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote:
                quote = None
            continue
        if char in {"'", '"', "`"}:
            quote = char
        elif char == "{":
            if depth == 0:
                start = index
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0 and start is not None:
                objects.append(source[start:index + 1])
                start = None
    return objects


def named_array(source: str, name: str) -> str:
    marker = f"const {name} ="
    declaration = source.index(marker)
    start = source.index("[", declaration + len(marker))
    end = find_matching(source, start, "[", "]")
    return source[start + 1:end]


def push_segments(source: str) -> list[str]:
    segments: list[str] = []
    marker = "algorithms.push("
    cursor = 0
    while True:
        call = source.find(marker, cursor)
        if call < 0:
            return segments
        start = call + len(marker) - 1
        end = find_matching(source, start, "(", ")")
        segments.append(source[start + 1:end])
        cursor = end + 1


def decode_template(raw: str) -> str:
    if "${" in raw:
        raise ValueError("Template interpolation is not supported in algorithm documentation fields")
    decoded: list[str] = []
    index = 0
    escapes = {"n": "\n", "r": "\r", "t": "\t", "`": "`", "\\": "\\", "$": "$"}
    while index < len(raw):
        if raw[index] == "\\" and index + 1 < len(raw):
            decoded.append(escapes.get(raw[index + 1], raw[index + 1]))
            index += 2
        else:
            decoded.append(raw[index])
            index += 1
    return "".join(decoded)


def field_value(block: str, field: str) -> str | None:
    match = re.search(rf"(?:^|[,{{])\s*{re.escape(field)}\s*:\s*", block, flags=re.MULTILINE)
    if not match:
        return None
    start = match.end()
    quote = block[start]
    if quote not in {"'", '"', "`"}:
        return None
    escaped = False
    for end in range(start + 1, len(block)):
        char = block[end]
        if escaped:
            escaped = False
        elif char == "\\":
            escaped = True
        elif char == quote:
            token = block[start:end + 1]
            return decode_template(token[1:-1]) if quote == "`" else ast.literal_eval(token)
    raise ValueError(f"Unclosed {field!r} string")


def parse_math_notation() -> dict[str, dict[str, str]]:
    source = MATH_PATH.read_text(encoding="utf-8")
    match = re.search(r"Object\.freeze\(\s*(\{.*\})\s*\);", source, flags=re.DOTALL)
    if not match:
        raise ValueError("Could not parse MATH_NOTATION from math-notation.js")
    notation = json.loads(match.group(1))
    for name, item in notation.items():
        if set(item) != {"expression", "explanation"} or not all(item.values()):
            raise ValueError(f"Mathematical notation for {name} is incomplete")
    return notation


def parse_algorithms() -> list[Algorithm]:
    source = APP_PATH.read_text(encoding="utf-8")
    records: list[dict[str, str]] = []

    blocks = object_literals(named_array(source, "algorithms"))
    for segment in push_segments(source):
        blocks.extend(object_literals(segment))

    for block in blocks:
        name = field_value(block, "name")
        if not name:
            continue
        record = {
            field: field_value(block, field) or ""
            for field in ("name", "short", "group", "category", "summary", "input", "process", "output", "formula", "use", "python")
        }
        record["group"] = record["group"] or "ml"
        records.append(record)

    for block in object_literals(named_array(source, "sortingDefinitions")):
        record = {
            field: field_value(block, field) or ""
            for field in ("name", "short", "category", "summary", "process", "formula", "use", "python")
        }
        record.update({
            "group": "sorting",
            "input": "An unordered array of comparable values.",
            "output": "The same values arranged from smallest to largest.",
        })
        records.append(record)

    notation = parse_math_notation()
    record_names = {record["name"] for record in records}
    if set(notation) != record_names:
        missing = sorted(record_names - set(notation))
        extra = sorted(set(notation) - record_names)
        raise ValueError(f"Mathematical notation is out of sync; missing={missing}, extra={extra}")
    if set(PRACTICAL_TUTORIALS) != record_names:
        missing = sorted(record_names - set(PRACTICAL_TUTORIALS))
        extra = sorted(set(PRACTICAL_TUTORIALS) - record_names)
        raise ValueError(f"Practical tutorials are out of sync; missing={missing}, extra={extra}")
    for record in records:
        record["formula"] = notation[record["name"]]["expression"]
        record["notation"] = notation[record["name"]]["explanation"]

    group_order = {group: index for index, group in enumerate(GROUPS)}
    algorithms = [Algorithm(**record) for record in records]
    algorithms.sort(key=lambda item: group_order[item.group])

    names = [algorithm.name for algorithm in algorithms]
    if len(algorithms) != 40 or len(set(names)) != 40:
        raise ValueError(f"Expected 40 unique algorithms, found {len(algorithms)} ({len(set(names))} unique)")
    for algorithm in algorithms:
        missing = [
            field for field in ("name", "category", "summary", "input", "process", "output", "formula", "notation", "use", "python")
            if not getattr(algorithm, field)
        ]
        if missing:
            raise ValueError(f"{algorithm.name} is missing documentation fields: {', '.join(missing)}")
    return algorithms


def short_description(algorithm: Algorithm, library: str | None = None) -> str:
    if library:
        value = (
            f"Learn {algorithm.name} with a step-by-step tutorial, clear formula, "
            f"from-scratch Python, and a practical {library} example, including evaluation and common pitfalls."
        )
    else:
        value = (
            f"Learn {algorithm.name}: {algorithm.summary} "
            "Explore how it works, its formula, applications, and Python implementation."
        )
    if len(value) <= 160:
        return value
    shortened = value[:157].rsplit(" ", 1)[0].rstrip(".,;:") + "…"
    return shortened


def structured_block(data: dict) -> tuple[str, str]:
    text = "\n" + json.dumps(data, ensure_ascii=False, indent=2) + "\n  "
    digest = base64.b64encode(hashlib.sha256(text.encode()).digest()).decode()
    return text, f"sha256-{digest}"


PRIVACY_NOTICE = (
    '<details><summary>Privacy and cookies</summary><p>'
    'Google Analytics 4 counts page views without analytics cookies before you choose. '
    'We use these cookies only with your permission. We remember your choice for 180 days. '
    'Choose “Stop analytics” in “Cookie settings” to stop measurement at any time.</p></details>'
)


def page_shell(
    *,
    title: str,
    description: str,
    canonical: str,
    body: str,
    structured_data: dict,
    stylesheet: str,
    favicon: str,
    image: str,
    page_type: str = "article",
) -> tuple[str, str]:
    structured_text, csp_hash = structured_block(structured_data)
    escaped_title = html.escape(title, quote=True)
    escaped_description = html.escape(description, quote=True)
    escaped_canonical = html.escape(canonical, quote=True)
    # frame-ancestors is valid only in the HTTP response header.
    csp = document_csp([csp_hash]).removesuffix("; frame-ancestors 'none'")
    document = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="#050d14" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="#f3f7fb" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#07121c">
  <meta http-equiv="Content-Security-Policy" content="{html.escape(csp, quote=True)}">
  <title>{escaped_title}</title>
  <meta name="description" content="{escaped_description}">
  <meta name="author" content="Algorithms Visualized">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <link rel="canonical" href="{escaped_canonical}">
  <link rel="alternate" hreflang="en" href="{escaped_canonical}">
  <link rel="alternate" hreflang="x-default" href="{escaped_canonical}">
  <meta property="og:title" content="{escaped_title}">
  <meta property="og:description" content="{escaped_description}">
  <meta property="og:type" content="{page_type}">
  <meta property="og:site_name" content="Algorithms Visualized">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="{escaped_canonical}">
  <meta property="og:image" content="{html.escape(image, quote=True)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Algorithms Visualized interactive learning studio">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{escaped_title}">
  <meta name="twitter:description" content="{escaped_description}">
  <meta name="twitter:image" content="{html.escape(image, quote=True)}">
  <link rel="icon" type="image/svg+xml" href="{html.escape(favicon, quote=True)}">
  <link rel="stylesheet" href="{html.escape(stylesheet, quote=True)}">
  <script type="application/ld+json" id="structuredData">{structured_text}</script>
  <script defer src="/ga4/analytics.js"></script>
</head>
{body}
</html>
"""
    return document, csp_hash


def algorithm_page(
    algorithm: Algorithm,
    algorithms: list[Algorithm],
    public_url: str,
    last_modified: str,
) -> tuple[str, str]:
    group = GROUPS[algorithm.group]
    tutorial = PRACTICAL_TUTORIALS[algorithm.name]
    install_label = (
        "Install the required package"
        if tutorial["install"].startswith("python -m pip install ")
        else "Verify your Python installation"
    )
    canonical = f"{public_url}docs/{algorithm.group}/{algorithm.slug}/"
    interactive = f"../../../#{algorithm.group}/{algorithm.slug}"
    same_group = [item for item in algorithms if item.group == algorithm.group]
    position = same_group.index(algorithm)
    previous = same_group[position - 1] if position else None
    following = same_group[position + 1] if position + 1 < len(same_group) else None
    related = [
        item for item in same_group
        if item != algorithm and item not in {previous, following}
    ][:3]
    title = f"{algorithm.name} Tutorial & Python Guide | AlgoViz"
    if len(title) > 65:
        title = f"{algorithm.name} Python Tutorial | AlgoViz"
    description = short_description(algorithm, tutorial["library"])
    image = f"{public_url}assets/social-card.png"
    prerequisites_markup = "".join(
        f"<li>{html.escape(item)}</li>" for item in GROUP_PREREQUISITES[algorithm.group]
    )
    evaluation_markup = "".join(
        f"<li>{html.escape(item)}</li>" for item in tutorial["evaluate"]
    )
    pitfalls_markup = "".join(
        f"<li>{html.escape(item)}</li>" for item in tutorial["pitfalls"]
    )
    checklist_markup = "".join(
        f'<li><span aria-hidden="true">✓</span>{html.escape(item)}</li>'
        for item in GROUP_CHECKLISTS[algorithm.group]
    )

    structured_data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "additionalType": "https://schema.org/TechArticle",
                "@id": canonical + "#article",
                "headline": f"{algorithm.name} tutorial",
                "description": description,
                "url": canonical,
                "mainEntityOfPage": canonical,
                "image": image,
                "datePublished": last_modified,
                "dateModified": last_modified,
                "inLanguage": "en",
                "articleSection": group["label"],
                "keywords": [
                    algorithm.name,
                    algorithm.category,
                    f"{algorithm.name} algorithm",
                    f"{algorithm.name} Python",
                    f"{algorithm.name} tutorial",
                    tutorial["library"],
                    group["label"],
                ],
                "author": {"@type": "Organization", "name": "Algorithms Visualized", "url": public_url},
                "publisher": {"@type": "Organization", "name": "Algorithms Visualized", "url": public_url},
                "isPartOf": {"@id": public_url + "docs/#collection"},
                "about": {"@type": "Thing", "name": algorithm.name, "description": algorithm.summary},
                "educationalLevel": "Beginner to intermediate",
                "learningResourceType": "Algorithm documentation",
                "genre": "Technical documentation",
                "mentions": {
                    "@type": "SoftwareApplication",
                    "name": tutorial["library"],
                    "applicationCategory": "DeveloperApplication",
                    "url": tutorial["reference"],
                },
            },
            {
                "@type": "BreadcrumbList",
                "@id": canonical + "#breadcrumbs",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Algorithms Visualized", "item": public_url},
                    {"@type": "ListItem", "position": 2, "name": "Documentation", "item": public_url + "docs/"},
                    {"@type": "ListItem", "position": 3, "name": group["label"], "item": public_url + f"docs/#{algorithm.group}"},
                    {"@type": "ListItem", "position": 4, "name": algorithm.name, "item": canonical},
                ],
            },
        ],
    }

    related_markup = "".join(
        f'<li><a href="../../{item.group}/{item.slug}/"><strong>{html.escape(item.name)}</strong>'
        f"<span>{html.escape(item.summary)}</span></a></li>"
        for item in related
    )
    pager = "".join([
        (
            f'<a class="pager-link pager-previous" href="../{previous.slug}/">'
            f'<span>← Previous</span><strong>{html.escape(previous.name)}</strong></a>'
            if previous else '<span class="pager-spacer"></span>'
        ),
        (
            f'<a class="pager-link pager-next" href="../{following.slug}/">'
            f'<span>Next →</span><strong>{html.escape(following.name)}</strong></a>'
            if following else '<span class="pager-spacer"></span>'
        ),
    ])

    body = f"""<body data-group="{algorithm.group}">
  <header class="site-header">
    <a class="brand" href="../../../" aria-label="Algorithms Visualized home">
      <span class="brand-mark" aria-hidden="true">A</span>
      <span>Algorithms Visualized</span>
    </a>
    <nav aria-label="Primary navigation">
      <a href="../../">Documentation</a>
      <a class="header-cta" href="{interactive}">Open visualization</a>
    </nav>
  </header>

  <main>
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="../../../">Home</a></li>
        <li><a href="../../">Documentation</a></li>
        <li><a href="../../#{algorithm.group}">{html.escape(group["label"])}</a></li>
        <li aria-current="page">{html.escape(algorithm.name)}</li>
      </ol>
    </nav>

    <article>
      <header class="article-hero">
        <div class="article-kicker"><span></span>{html.escape(group["label"])} · {position + 1} of {len(same_group)}</div>
        <h1>{html.escape(algorithm.name)} tutorial</h1>
        <p class="article-lead">{html.escape(algorithm.summary)} Learn the concept, implement it from scratch, and apply it with {html.escape(tutorial["library"])}.</p>
        <div class="hero-actions">
          <a class="button primary" href="{interactive}">Explore the interactive visualization <span aria-hidden="true">→</span></a>
          <a class="button secondary" href="#library-tutorial">Open practical tutorial</a>
        </div>
        <dl class="quick-facts">
          <div><dt>Category</dt><dd>{html.escape(algorithm.category)}</dd></div>
          <div><dt>Core idea</dt><dd><code>{html.escape(algorithm.formula)}</code></dd></div>
          <div><dt>Typical use</dt><dd>{html.escape(algorithm.use)}</dd></div>
          <div><dt>Practical tool</dt><dd>{html.escape(tutorial["library"])}</dd></div>
        </dl>
      </header>

      <div class="article-layout">
        <div class="article-content">
          <section id="overview">
            <p class="section-label">Overview</p>
            <h2>What is {html.escape(algorithm.name)}?</h2>
            <p>{html.escape(algorithm.name)} is a {html.escape(algorithm.category.lower())} technique. {html.escape(algorithm.summary)} Its central idea is summarized by <span class="inline-math" role="math">{html.escape(algorithm.formula)}</span>.</p>
            <p>This guide connects theory to practice. You will trace the input, intermediate process, and output; decode the notation; run a dependency-light implementation; then repeat the workflow with {html.escape(tutorial["library"])} and evaluate the result.</p>
            <div class="learning-objectives">
              <h3>By the end of this tutorial, you will be able to</h3>
              <ul>
                <li>Explain when {html.escape(algorithm.name)} is appropriate and what assumptions it makes.</li>
                <li>Read its mathematical notation or complexity statement without guessing what the symbols mean.</li>
                <li>Follow and modify a from-scratch Python implementation.</li>
                <li>Build a practical workflow with {html.escape(tutorial["library"])} and choose useful evaluation checks.</li>
              </ul>
            </div>
          </section>

          <section id="prerequisites">
            <p class="section-label">Preparation</p>
            <h2>Prerequisites and tools</h2>
            <p>You do not need an advanced software stack. Start with a recent Python environment and the fundamentals below, then install only the packages used by the practical example.</p>
            <ul class="bullet-list">{prerequisites_markup}</ul>
            <div class="tool-summary">
              <div><span>Language</span><strong>Python 3</strong></div>
              <div><span>Primary library</span><strong>{html.escape(tutorial["library"])}</strong></div>
              <div><span>Learning mode</span><strong>From scratch + library</strong></div>
            </div>
          </section>

          <section id="how-it-works">
            <p class="section-label">Process</p>
            <h2>How {html.escape(algorithm.name)} works</h2>
            <ol class="process-list process-list-detailed">
              <li><span>1</span><div><h3>Input</h3><p>{html.escape(algorithm.input)}</p></div></li>
              <li><span>2</span><div><h3>Prepare and configure</h3><p>Check shapes, value ranges, ordering assumptions, missing values, and the parameters that control the algorithm’s behavior.</p></div></li>
              <li><span>3</span><div><h3>Algorithm process</h3><p>{html.escape(algorithm.process)}</p></div></li>
              <li><span>4</span><div><h3>Output</h3><p>{html.escape(algorithm.output)}</p></div></li>
              <li><span>5</span><div><h3>Validate</h3><p>{html.escape(tutorial["evaluate"][0])}</p></div></li>
            </ol>
          </section>

          <section id="formula">
            <p class="section-label">Core concept</p>
            <h2>Formula and intuition</h2>
            <div class="formula-panel">
              <div class="math-expression" role="math" aria-describedby="formula-notation">{html.escape(algorithm.formula)}</div>
              <p class="formula-notation" id="formula-notation">{html.escape(algorithm.notation)}</p>
            </div>
            <p>The notation captures the main operation or complexity statement behind {html.escape(algorithm.name)}. Read it together with the symbol key above and the step-by-step process in this guide.</p>
          </section>

          <section id="applications">
            <p class="section-label">Applications</p>
            <h2>When to use {html.escape(algorithm.name)}</h2>
            <p>{html.escape(algorithm.use)}</p>
            <div class="note-card">
              <strong>Learning tip</strong>
              <p>Change one parameter at a time in the interactive lesson, replay the animation, and connect the visible change to the input, process, and output described above.</p>
            </div>
          </section>

          <section id="python-implementation">
            <p class="section-label">Implementation</p>
            <h2>{html.escape(algorithm.name)} from scratch in Python</h2>
            <p>This dependency-light example emphasizes the algorithm’s mechanics so each important step remains visible.</p>
            <div class="code-heading"><span>Python</span><span>Educational implementation</span></div>
            <pre><code>{html.escape(algorithm.python)}</code></pre>
            <div class="code-note">
              <strong>How to use this example</strong>
              <p>Run it once unchanged, inspect the output, and then alter one input or parameter. The compact implementation is designed for learning; use the tested library workflow below for real projects.</p>
            </div>
          </section>

          <section id="library-tutorial">
            <p class="section-label">Practical tutorial</p>
            <h2>Build {html.escape(algorithm.name)} with {html.escape(tutorial["library"])}</h2>
            <p>{html.escape(tutorial["why"])}</p>
            <div class="tutorial-panel">
              <div>
                <span class="tutorial-eyebrow">Recommended environment</span>
                <h3>JupyterLab, Google Colab, or VS Code</h3>
                <p>Create an isolated virtual environment for a local project, or paste the cells into a hosted notebook. Pin package versions before deploying a reproducible application.</p>
              </div>
              <div class="install-command">
                <span>{install_label}</span>
                <code>{html.escape(tutorial["install"])}</code>
              </div>
            </div>
            <ol class="tutorial-steps">
              <li><strong>Prepare the data.</strong><span>{html.escape(algorithm.input)} Validate its shape, type, range, and ordering before training or execution.</span></li>
              <li><strong>Configure the algorithm.</strong><span>Begin with explicit, conservative parameters and a fixed random seed whenever the library supports one.</span></li>
              <li><strong>Fit or execute.</strong><span>{html.escape(algorithm.process)}</span></li>
              <li><strong>Inspect the result.</strong><span>{html.escape(algorithm.output)} Then apply the evaluation checks in the next section.</span></li>
            </ol>
            <div class="code-heading"><span>Python</span><span>{html.escape(tutorial["library"])} workflow</span></div>
            <pre><code>{html.escape(tutorial["code"])}</code></pre>
            <p class="official-reference">API details and version-specific options: <a href="{html.escape(tutorial["reference"], quote=True)}" rel="noopener noreferrer">official {html.escape(tutorial["library"])} reference →</a></p>
          </section>

          <section id="evaluation">
            <p class="section-label">Evaluation</p>
            <h2>How to evaluate the result</h2>
            <p>A successful run is not enough. Evaluate the output against the intended use, compare it with a simple baseline, and preserve a genuinely unseen test case whenever the task involves learned parameters.</p>
            <ul class="insight-list evaluation-list">{evaluation_markup}</ul>
            <div class="note-card">
              <strong>Reproducibility check</strong>
              <p>Record the data version, package versions, parameters, random seeds, and evaluation procedure. Re-run the same workflow before publishing a benchmark or deploying a model.</p>
            </div>
          </section>

          <section id="pitfalls">
            <p class="section-label">Common mistakes</p>
            <h2>Pitfalls and how to avoid them</h2>
            <p>These failure modes are common in tutorials and production systems. Treat them as review questions, not just after-the-fact debugging advice.</p>
            <ul class="insight-list pitfall-list">{pitfalls_markup}</ul>
          </section>

          <section id="production-checklist">
            <p class="section-label">Project checklist</p>
            <h2>Before using {html.escape(algorithm.name)} in a project</h2>
            <ul class="checklist">{checklist_markup}</ul>
          </section>

          <section id="references">
            <p class="section-label">Further reading</p>
            <h2>Official documentation and next steps</h2>
            <div class="reference-card">
              <div>
                <span>Primary software reference</span>
                <strong>{html.escape(tutorial["library"])}</strong>
                <p>Use the official documentation to confirm supported parameters, current defaults, input requirements, and version changes.</p>
              </div>
              <a class="button secondary" href="{html.escape(tutorial["reference"], quote=True)}" rel="noopener noreferrer">Read official documentation →</a>
            </div>
            <p>This guide is an educational introduction, not a substitute for domain validation. For consequential applications, review the source documentation, test against representative data, and involve a subject-matter expert.</p>
          </section>

          <section id="interactive-lesson" class="interactive-callout">
            <div>
              <p class="section-label">Learn by doing</p>
              <h2>See {html.escape(algorithm.name)} in motion</h2>
              <p>Open the interactive lesson to adjust parameters, scrub through the process, replay the animation, and compare the explanation with the Python code.</p>
            </div>
            <a class="button primary" href="{interactive}">Launch visualization →</a>
          </section>

          <section id="related">
            <p class="section-label">Continue learning</p>
            <h2>Related {html.escape(group["label"].lower())} guides</h2>
            <ul class="related-grid">{related_markup}</ul>
          </section>

          <nav class="article-pager" aria-label="Documentation pagination">{pager}</nav>
        </div>

        <aside class="table-of-contents">
          <strong>On this page</strong>
          <nav aria-label="Table of contents">
            <a href="#overview">Overview</a>
            <a href="#prerequisites">Prerequisites</a>
            <a href="#how-it-works">How it works</a>
            <a href="#formula">Formula and intuition</a>
            <a href="#applications">When to use it</a>
            <a href="#python-implementation">From-scratch Python</a>
            <a href="#library-tutorial">{html.escape(tutorial["library"])} tutorial</a>
            <a href="#evaluation">Evaluation</a>
            <a href="#pitfalls">Pitfalls</a>
            <a href="#production-checklist">Project checklist</a>
            <a href="#references">Official reference</a>
            <a href="#related">Related guides</a>
          </nav>
          <div class="updated">
            <span>Published by <a href="../../../">Algorithms Visualized</a></span>
            <span>Updated <time datetime="{last_modified}">{last_modified}</time></span>
          </div>
        </aside>
      </div>
    </article>
  </main>

  <footer>
    <div>
      <p>Clear, visual explanations for machine learning, LLM, and sorting algorithms.</p>
      {PRIVACY_NOTICE}
    </div>
    <nav aria-label="Footer navigation"><a href="../../../">Interactive studio</a><a href="../../">All documentation</a><a href="../../../sitemap.xml">Sitemap</a></nav>
  </footer>
</body>"""
    return page_shell(
        title=title,
        description=description,
        canonical=canonical,
        body=body,
        structured_data=structured_data,
        stylesheet="../../docs.css",
        favicon="../../../assets/favicon.svg",
        image=image,
    )


def docs_index(algorithms: list[Algorithm], public_url: str, last_modified: str) -> tuple[str, str]:
    canonical = public_url + "docs/"
    description = "Learn 40 ML, LLM, and sorting algorithms with formulas, visualizations, from-scratch Python, practical library tutorials, evaluation, and pitfalls."
    image = public_url + "assets/social-card.png"
    groups_markup: list[str] = []
    for group_key, group in GROUPS.items():
        items = [item for item in algorithms if item.group == group_key]
        cards = "".join(
            f'<li><a href="{group_key}/{item.slug}/"><span class="doc-card-category">{html.escape(item.category)}</span>'
            f'<strong>{html.escape(item.name)}</strong><p>{html.escape(item.summary)}</p>'
            '<span class="doc-card-link">Read guide →</span></a></li>'
            for item in items
        )
        groups_markup.append(
            f'<section class="docs-group" id="{group_key}"><header><div><p class="section-label">{len(items)} guides</p>'
            f'<h2>{html.escape(group["label"])}</h2></div><p>{html.escape(group["description"])}</p></header>'
            f'<ul class="docs-grid">{cards}</ul></section>'
        )

    structured_data = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": canonical + "#collection",
                "name": "Algorithm documentation",
                "description": description,
                "url": canonical,
                "inLanguage": "en",
                "dateModified": last_modified,
                "isPartOf": {"@type": "WebSite", "name": "Algorithms Visualized", "url": public_url},
                "mainEntity": {"@id": canonical + "#guides"},
            },
            {
                "@type": "ItemList",
                "@id": canonical + "#guides",
                "name": "Algorithm documentation guides",
                "numberOfItems": len(algorithms),
                "itemListElement": [
                    {
                        "@type": "ListItem",
                        "position": index,
                        "name": item.name,
                        "url": f"{canonical}{item.group}/{item.slug}/",
                    }
                    for index, item in enumerate(algorithms, 1)
                ],
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Algorithms Visualized", "item": public_url},
                    {"@type": "ListItem", "position": 2, "name": "Documentation", "item": canonical},
                ],
            },
        ],
    }
    body = f"""<body class="docs-index">
  <header class="site-header">
    <a class="brand" href="../" aria-label="Algorithms Visualized home"><span class="brand-mark" aria-hidden="true">A</span><span>Algorithms Visualized</span></a>
    <nav aria-label="Primary navigation"><a aria-current="page" href="./">Documentation</a><a class="header-cta" href="../#ml/linear-regression">Open visualization</a></nav>
  </header>
  <main>
    <nav class="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="../">Home</a></li><li aria-current="page">Documentation</li></ol></nav>
    <header class="docs-hero">
      <p class="article-kicker"><span></span>Complete learning library</p>
      <h1>Algorithm documentation</h1>
      <p>Learn 40 machine learning, LLM, and sorting algorithms through clear theory, readable formulas, from-scratch Python, practical library workflows, evaluation guidance, and interactive visualizations.</p>
      <nav class="group-jump" aria-label="Documentation categories">
        <a href="#ml">Machine Learning <span>20</span></a>
        <a href="#llm">LLM Algorithms <span>10</span></a>
        <a href="#sorting">Sorting Algorithms <span>10</span></a>
      </nav>
    </header>
    <section class="guide-overview" aria-labelledby="guide-overview-title">
      <header>
        <p class="section-label">A complete learning path</p>
        <h2 id="guide-overview-title">What every algorithm guide includes</h2>
        <p>Each page is written as a standalone tutorial, so you can start with one concept and progress from intuition to a reproducible implementation.</p>
      </header>
      <div class="guide-features">
        <article><span>01</span><h3>Concept and notation</h3><p>A plain-language explanation, process breakdown, readable formula, and definition of every important symbol.</p></article>
        <article><span>02</span><h3>Two Python paths</h3><p>A compact from-scratch implementation followed by a practical example using a widely adopted library.</p></article>
        <article><span>03</span><h3>Evaluation and pitfalls</h3><p>Task-appropriate checks, common mistakes, reproducibility advice, and a project-readiness checklist.</p></article>
        <article><span>04</span><h3>Interactive practice</h3><p>A linked visualization for replaying the algorithm, adjusting parameters, and connecting code to behavior.</p></article>
      </div>
    </section>
    <section class="toolkit" aria-labelledby="toolkit-title">
      <div>
        <p class="section-label">Common tools</p>
        <h2 id="toolkit-title">Programs and Python libraries used</h2>
        <p>The examples favor approachable, established tools. You can run them locally in JupyterLab or VS Code, or in a hosted notebook such as Google Colab.</p>
      </div>
      <div class="toolkit-grid">
        <article><strong>NumPy + scikit-learn</strong><span>Classical ML, preprocessing, metrics, model selection, clustering, and dimensionality reduction.</span></article>
        <article><strong>PyTorch</strong><span>Neural networks, backpropagation, embeddings, attention, and transformer building blocks.</span></article>
        <article><strong>Hugging Face</strong><span>Tokenizers and Transformers workflows for practical language-model inference.</span></article>
        <article><strong>Python standard library</strong><span>Readable sorting implementations compared with production-ready <code>sorted()</code> and <code>list.sort()</code>.</span></article>
      </div>
    </section>
    {''.join(groups_markup)}
  </main>
  <footer>
    <div>
      <p>Clear, visual explanations for machine learning, LLM, and sorting algorithms.</p>
      {PRIVACY_NOTICE}
    </div>
    <nav aria-label="Footer navigation"><a href="../">Interactive studio</a><a href="../sitemap.xml">Sitemap</a></nav>
  </footer>
</body>"""
    return page_shell(
        title="Algorithm Documentation: ML, LLM & Sorting | AlgoViz",
        description=description,
        canonical=canonical,
        body=body,
        structured_data=structured_data,
        stylesheet="docs.css",
        favicon="../assets/favicon.svg",
        image=image,
        page_type="website",
    )


def build_sitemap(algorithms: list[Algorithm], public_url: str, last_modified: str) -> str:
    page_urls = [
        (public_url, "1.0", "weekly"),
        (public_url + "docs/", "0.9", "weekly"),
        *[
            (f"{public_url}docs/{item.group}/{item.slug}/", "0.8", "monthly")
            for item in algorithms
        ],
    ]
    entries: list[str] = []
    for index, (url, priority, frequency) in enumerate(page_urls):
        image_markup = ""
        if index == 0:
            image_markup = f"""
    <image:image>
      <image:loc>{html.escape(public_url)}assets/social-card.png</image:loc>
      <image:title>Algorithms Visualized interactive learning studio</image:title>
      <image:caption>Interactive machine learning, LLM, and sorting algorithm lessons with animations and Python code.</image:caption>
    </image:image>"""
        entries.append(
            f"""  <url>
    <loc>{html.escape(url)}</loc>
    <lastmod>{last_modified}</lastmod>
    <changefreq>{frequency}</changefreq>
    <priority>{priority}</priority>{image_markup}
  </url>"""
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n'
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )


def root_structured_hash() -> str:
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    match = re.search(
        r'<script type="application/ld\+json" id="structuredData">(.*?)</script>',
        source,
        flags=re.DOTALL,
    )
    if not match:
        raise ValueError("Root JSON-LD block is missing")
    digest = base64.b64encode(hashlib.sha256(match.group(1).encode()).digest()).decode()
    return f"sha256-{digest}"


def document_csp(csp_hashes: list[str]) -> str:
    allowed = " ".join(["'self'", *(f"'{value}'" for value in dict.fromkeys(csp_hashes))])
    return (
        f"default-src 'self'; script-src {allowed}; "
        "style-src 'self'; img-src 'self' data:; connect-src 'none'; frame-src 'self'; font-src 'self'; "
        "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    )


def update_headers(routes: dict[str, list[str]]) -> None:
    # Static hosts can merge overlapping rules, so never apply the page's
    # frame denial to the internal analytics document or to the offline worker.
    path = ROOT / "_headers"
    marker = "# Generated document policies"
    shared, found, _ = path.read_text(encoding="utf-8").partition(marker)
    if not found:
        raise ValueError(f"{marker} missing from _headers")
    sections = []
    for route, hashes in routes.items():
        headers = f"{route}\n  X-Frame-Options: DENY\n  Content-Security-Policy: {document_csp(hashes)}"
        if route == "/404.html":
            headers += "\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex, follow"
        sections.append(headers)
    path.write_text(shared + marker + "\n" + "\n\n".join(sections) + "\n", encoding="utf-8")


def generate_site_docs() -> int:
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    public_url = config["public_url"]
    last_modified = config["last_modified"]
    algorithms = parse_algorithms()
    home = [root_structured_hash()]
    policies = {"/": home, "/index.html": home, "/404.html": []}

    DOCS_ROOT.mkdir(exist_ok=True)
    index_source, index_hash = docs_index(algorithms, public_url, last_modified)
    (DOCS_ROOT / "index.html").write_text(index_source, encoding="utf-8")
    policies["/docs/"] = policies["/docs/index.html"] = [index_hash]

    for algorithm in algorithms:
        page_source, page_hash = algorithm_page(algorithm, algorithms, public_url, last_modified)
        destination = DOCS_ROOT / algorithm.group / algorithm.slug
        destination.mkdir(parents=True, exist_ok=True)
        (destination / "index.html").write_text(page_source, encoding="utf-8")
        policies.setdefault(f"/docs/{algorithm.group}/*", []).append(page_hash)

    (ROOT / "sitemap.xml").write_text(
        build_sitemap(algorithms, public_url, last_modified),
        encoding="utf-8",
    )
    update_headers(policies)
    return len(algorithms)


def main() -> None:
    count = generate_site_docs()
    print(f"Generated documentation for {count} algorithms in {DOCS_ROOT}")
    print(f"Updated sitemap.xml and {count + 2} structured-data CSP hashes")


if __name__ == "__main__":
    main()
