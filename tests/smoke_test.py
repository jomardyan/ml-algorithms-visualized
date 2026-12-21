"""Dependency-free production checks for the static Algorithms Visualized app."""

from __future__ import annotations

import ast
import base64
import hashlib
import json
import re
import runpy
import struct
import sys
from collections import Counter
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
SEO_CONFIG = json.loads((ROOT / "seo.config.json").read_text(encoding="utf-8"))
PUBLIC_URL = SEO_CONFIG["public_url"]


class AppHTMLParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.references: list[str] = []
        self.metas: list[dict[str, str | None]] = []
        self.links: list[dict[str, str | None]] = []
        self.anchor_hrefs: list[str] = []
        self.tags: Counter[str] = Counter()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        self.tags[tag] += 1
        if values.get("id"):
            self.ids.append(values["id"])
        if tag == "meta":
            self.metas.append(values)
        if tag == "link":
            self.links.append(values)
        if tag == "a" and values.get("href"):
            self.anchor_hrefs.append(values["href"])
        for attribute in ("src", "href"):
            value = values.get(attribute)
            if value:
                self.references.append(value)


def fail(message: str) -> None:
    raise AssertionError(message)


def check_html() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    parser = AppHTMLParser()
    parser.feed(html)
    duplicates = [item for item, count in Counter(parser.ids).items() if count > 1]
    if duplicates:
        fail(f"Duplicate HTML ids: {', '.join(duplicates)}")

    required_ids = {
        "visualCanvas", "algorithmNav", "algorithmNavPanel", "catalogTabs", "themeToggle",
        "installButton", "installStatus",
        "animateButton", "timeline", "speedSelect", "viewCodeButton", "documentationLink",
        "algorithmNotation", "controls", "previousButton", "nextButton", "codeDialog",
    }
    missing_ids = sorted(required_ids - set(parser.ids))
    if missing_ids:
        fail(f"Missing required UI ids: {', '.join(missing_ids)}")

    for match in re.finditer(r"<(?:div|span)\b([^>]*)\baria-label=", html):
        attributes = match.group(1)
        if not re.search(r"\brole=", attributes):
            fail("A generic div or span uses aria-label without a permitted semantic role")
    for group_name in ("Application options", "Project scope", "Algorithm flow"):
        if f'role="group" aria-label="{group_name}"' not in html:
            fail(f"The named {group_name} container is missing its accessible group role")
    if re.search(r"<nav\b[^>]*\brole=[\"']tabpanel[\"']", html, re.IGNORECASE):
        fail("A nav element cannot use the ARIA tabpanel role")
    if 'id="algorithmNavPanel" role="tabpanel"' not in html:
        fail("Algorithm catalog must expose a dedicated tabpanel container")

    for reference in parser.references:
        parsed = urlsplit(reference)
        if parsed.scheme or reference.startswith(("#", "data:")):
            continue
        target = ROOT / parsed.path.lstrip("/")
        if not target.exists():
            fail(f"Missing referenced asset: {reference}")

    title_match = re.search(r"<title>(.*?)</title>", html, flags=re.DOTALL)
    if not title_match or not 30 <= len(title_match.group(1).strip()) <= 65:
        fail("The page title should be 30-65 characters")
    if parser.tags["h1"] != 1:
        fail(f"Expected exactly one h1, found {parser.tags['h1']}")

    meta_by_name = {item.get("name"): item.get("content") for item in parser.metas if item.get("name")}
    meta_by_property = {item.get("property"): item.get("content") for item in parser.metas if item.get("property")}
    description = meta_by_name.get("description") or ""
    if not 120 <= len(description) <= 165:
        fail(f"Meta description should be 120-165 characters, found {len(description)}")
    for name in ("robots", "googlebot", "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
        if not meta_by_name.get(name):
            fail(f"Missing meta name={name}")
    for prop in ("og:title", "og:description", "og:type", "og:url", "og:image", "og:image:width", "og:image:height"):
        if not meta_by_property.get(prop):
            fail(f"Missing meta property={prop}")
    if meta_by_property["og:url"] != PUBLIC_URL:
        fail("Open Graph URL does not match the public URL")

    canonical = next((item.get("href") for item in parser.links if item.get("rel") == "canonical"), None)
    if canonical != PUBLIC_URL:
        fail(f"Canonical URL was {canonical!r}, expected {PUBLIC_URL!r}")
    alternate_languages = {item.get("hreflang") for item in parser.links if item.get("rel") == "alternate"}
    if not {"en", "x-default"}.issubset(alternate_languages):
        fail("Missing en or x-default alternate language URL")

    structured_match = re.search(
        r'<script type="application/ld\+json" id="structuredData">(.*?)</script>',
        html,
        flags=re.DOTALL,
    )
    if not structured_match:
        fail("Missing JSON-LD structured data")
    structured_text = structured_match.group(1)
    structured = json.loads(structured_text)
    graph_types = {item.get("@type") for item in structured.get("@graph", [])}
    if not {"WebSite", "Organization", "WebApplication", "ItemList"}.issubset(graph_types):
        fail(f"Structured data graph is incomplete: {sorted(graph_types)}")
    digest = base64.b64encode(hashlib.sha256(structured_text.encode()).digest()).decode()
    csp_hash = f"sha256-{digest}"
    csp_meta = next(
        (item.get("content") for item in parser.metas if item.get("http-equiv") == "Content-Security-Policy"),
        "",
    )
    headers = (ROOT / "_headers").read_text(encoding="utf-8")
    if csp_hash not in csp_meta or csp_hash not in headers:
        fail("JSON-LD CSP hash is missing or stale")


def check_analytics() -> None:
    for page in [ROOT / "index.html", ROOT / "404.html", *(ROOT / "docs").rglob("index.html")]:
        html = page.read_text(encoding="utf-8")
        if html.count('src="/ga4/analytics.js"') != 1 or "googletagmanager.com" in html:
            fail(f"{page} must load one local analytics script and no direct Google tag")
        parser = AppHTMLParser()
        parser.feed(html)
        csp = next(item["content"] for item in parser.metas if item.get("http-equiv") == "Content-Security-Policy")
        for rule in ("script-src 'self'", "frame-src 'self';", "connect-src 'none';"):
            if rule not in csp:
                fail(f"{page} lacks {rule}")
    headers = (ROOT / "_headers").read_text(encoding="utf-8")
    frame = headers.split("/ga4/frame.html\n")[-1].split("\n\n")[0]
    if "X-Frame-Options: SAMEORIGIN" not in frame or "frame-ancestors 'self'" not in frame:
        fail("The analytics document must be frameable only on the same origin")


def check_catalog() -> None:
    source = (ROOT / "assets" / "js" / "app.js").read_text(encoding="utf-8")
    names = re.findall(r"\bname:'([^']+)'", source)
    duplicates = [item for item, count in Counter(names).items() if count > 1]
    if duplicates:
        fail(f"Duplicate algorithm names: {', '.join(duplicates)}")
    if len(names) != 40:
        fail(f"Expected 40 algorithms, found {len(names)}")

    required = {
        "Backpropagation", "t-SNE", "Causal Self-Attention", "KV Cache",
        "Quick Sort", "Merge Sort", "Transformer Block", "Q-Learning",
    }
    missing = sorted(required - set(names))
    if missing:
        fail(f"Missing required algorithms: {', '.join(missing)}")

    slugs = [re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") for name in names]
    duplicate_slugs = [item for item, count in Counter(slugs).items() if count > 1]
    if duplicate_slugs:
        fail(f"Duplicate route slugs: {', '.join(duplicate_slugs)}")

    parser = AppHTMLParser()
    parser.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    lesson_links = {
        href for href in parser.anchor_hrefs
        if href.startswith(("#ml/", "#llm/", "#sorting/"))
    }
    if len(lesson_links) != len(names):
        fail(f"Expected {len(names)} static crawlable lesson links, found {len(lesson_links)}")

    snippets = re.findall(r"python:`(.*?)`", source, flags=re.DOTALL)
    encoded_snippets = re.findall(r"python:'((?:\\.|[^'\\])*)'", source, flags=re.DOTALL)
    for encoded in encoded_snippets:
        try:
            snippets.append(ast.literal_eval("'" + encoded + "'"))
        except (SyntaxError, ValueError) as error:
            raise AssertionError(f"Could not decode a Python example: {error}") from error
    if len(snippets) != len(names):
        fail(f"Expected one Python example per algorithm, found {len(snippets)} for {len(names)} algorithms")
    for index, snippet in enumerate(snippets, start=1):
        try:
            ast.parse(snippet)
        except SyntaxError as error:
            raise AssertionError(f"Python example {index} is invalid: {error}") from error

    tutorials = runpy.run_path(str(ROOT / "scripts" / "tutorial_content.py"))["PRACTICAL_TUTORIALS"]
    if set(tutorials) != set(names):
        fail("Practical library tutorials are out of sync with the algorithm catalog")
    allowed_reference_hosts = {
        "scikit-learn.org",
        "docs.pytorch.org",
        "huggingface.co",
        "gymnasium.farama.org",
        "docs.python.org",
    }
    for name, tutorial in tutorials.items():
        required_fields = {"library", "install", "reference", "why", "code", "evaluate", "pitfalls"}
        if set(tutorial) != required_fields:
            fail(f"{name} practical tutorial fields are incomplete")
        reference = urlsplit(tutorial["reference"])
        if reference.scheme != "https" or reference.netloc not in allowed_reference_hosts:
            fail(f"{name} must link to an official HTTPS software reference")
        if not (
            tutorial["install"].startswith("python -m pip install ")
            or tutorial["install"] == "python --version"
        ):
            fail(f"{name} must provide a portable Python setup command")
        if len(tutorial["evaluate"]) < 2 or len(tutorial["pitfalls"]) < 3:
            fail(f"{name} needs comprehensive evaluation and pitfall guidance")
        try:
            ast.parse(tutorial["code"])
        except SyntaxError as error:
            raise AssertionError(f"{name} practical library example is invalid: {error}") from error

    notation_source = (ROOT / "assets" / "js" / "math-notation.js").read_text(encoding="utf-8")
    notation_match = re.search(r"Object\.freeze\(\s*(\{.*\})\s*\);", notation_source, flags=re.DOTALL)
    if not notation_match:
        fail("math-notation.js does not contain a readable MATH_NOTATION object")
    notation = json.loads(notation_match.group(1))
    if set(notation) != set(names):
        fail("Mathematical notation entries are out of sync with the algorithm catalog")
    ambiguous_fragments = (
        "best split = max information gain", "density = pts", "min or max or avg",
        "token_ids", "causal_mask", "Kcache", "next_tokens",
    )
    for name, item in notation.items():
        if set(item) != {"expression", "explanation"}:
            fail(f"{name} mathematical notation must contain expression and explanation")
        if len(item["expression"]) < 8 or len(item["explanation"]) < 45:
            fail(f"{name} mathematical notation is too terse to be readable")
        if any(fragment in item["expression"] for fragment in ambiguous_fragments):
            fail(f"{name} still contains informal mathematical notation")
    if "MATH_NOTATION[algorithm.name]" not in source:
        fail("The interactive catalog does not apply the standardized mathematical notation")


def png_dimensions(path: Path) -> tuple[int, int]:
    data = path.read_bytes()[:24]
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        fail(f"{path.name} is not a valid PNG")
    return struct.unpack(">II", data[16:24])


def check_production_files() -> None:
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    for key in ("name", "short_name", "start_url", "display", "icons"):
        if not manifest.get(key):
            fail(f"Manifest is missing {key}")
    for icon in manifest["icons"]:
        if not (ROOT / icon["src"]).exists():
            fail(f"Manifest icon does not exist: {icon['src']}")
    for key in ("id", "start_url", "scope"):
        if manifest.get(key) != "./":
            fail(f"Manifest {key} must remain scope-relative for portable installation")

    headers = (ROOT / "_headers").read_text(encoding="utf-8")
    for header in ("Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy"):
        if header not in headers:
            fail(f"Production headers are missing {header}")

    if "User-agent:" not in (ROOT / "robots.txt").read_text(encoding="utf-8"):
        fail("robots.txt is malformed")

    for font in ("carlito-latin-400.woff2", "carlito-latin-700.woff2"):
        font_path = ROOT / "assets" / "fonts" / font
        if font_path.read_bytes()[:4] != b"wOF2":
            fail(f"{font} is missing or is not a valid WOFF2 file")
    if not (ROOT / "assets" / "fonts" / "OFL-Carlito.txt").exists():
        fail("Carlito font license is missing")
    stylesheet = (ROOT / "assets" / "css" / "styles.css").read_text(encoding="utf-8")
    if 'font-family: "Carlito"' not in stylesheet or "--font-sans:" not in stylesheet:
        fail("Carlito is not configured as the primary interface font")
    theme_init = (ROOT / "assets" / "js" / "theme-init.js").read_text(encoding="utf-8")
    for marker in (
        "prefers-color-scheme: dark",
        "dataset.themeSource",
        "systemTheme.matches",
    ):
        if marker not in theme_init:
            fail(f"Automatic system theme initialization is missing {marker}")
    app_source = (ROOT / "assets" / "js" / "app.js").read_text(encoding="utf-8")
    for marker in ("followSystemTheme", "addEventListener('change'", "addListener?.(followSystemTheme)"):
        if marker not in app_source:
            fail(f"Live system theme synchronization is missing {marker}")
    if "map-lesson-button" not in app_source or "li.tabIndex" in app_source:
        fail("Learning-map lessons must use native buttons without interactive list-item wrappers")
    index_source = (ROOT / "index.html").read_text(encoding="utf-8")
    if index_source.index("assets/js/theme-init.js") > index_source.index("assets/css/styles.css"):
        fail("Theme initialization must run before the main stylesheet to prevent a color flash")

    worker_path = ROOT / "service-worker.js"
    pwa_path = ROOT / "assets" / "js" / "pwa.js"
    if not worker_path.exists() or not pwa_path.exists():
        fail("PWA install scripts are missing")
    worker = worker_path.read_text(encoding="utf-8")
    cached_assets = re.findall(r"'./([^']+)'", worker)
    for asset in cached_assets:
        if asset and not (ROOT / asset).exists():
            fail(f"Service worker references a missing asset: {asset}")
    pwa = pwa_path.read_text(encoding="utf-8")
    for marker in ("beforeinstallprompt", "appinstalled", "serviceWorker.register"):
        if marker not in pwa:
            fail(f"PWA install flow is missing {marker}")


def check_documentation() -> None:
    docs_root = ROOT / "docs"
    if not (docs_root / "docs.css").exists() or not (docs_root / "index.html").exists():
        fail("Documentation index or stylesheet is missing")
    docs_stylesheet = (docs_root / "docs.css").read_text(encoding="utf-8")
    if "@media (prefers-color-scheme: light)" not in docs_stylesheet or "color-scheme: light" not in docs_stylesheet:
        fail("Documentation does not automatically follow the system light theme")

    source = (ROOT / "assets" / "js" / "app.js").read_text(encoding="utf-8")
    names = re.findall(r"\bname:'([^']+)'", source)
    group_names = ["ml"] * 20 + ["sorting"] * 10 + ["llm"] * 10
    expected_paths = {
        docs_root / group / re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") / "index.html"
        for name, group in zip(names, group_names)
    }
    pages = set(docs_root.glob("*/*/index.html"))
    if pages != expected_paths:
        missing = sorted(str(path.relative_to(ROOT)) for path in expected_paths - pages)
        extra = sorted(str(path.relative_to(ROOT)) for path in pages - expected_paths)
        fail(f"Documentation pages are out of sync; missing={missing}, extra={extra}")

    headers = (ROOT / "_headers").read_text(encoding="utf-8")
    tutorials = runpy.run_path(str(ROOT / "scripts" / "tutorial_content.py"))["PRACTICAL_TUTORIALS"]
    tutorial_by_path = {
        docs_root / group / re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") / "index.html": tutorials[name]
        for name, group in zip(names, group_names)
    }
    canonical_urls: set[str] = set()
    page_titles: set[str] = set()
    pages_to_check = [docs_root / "index.html", *sorted(pages)]

    for path in pages_to_check:
        source = path.read_text(encoding="utf-8")
        parser = AppHTMLParser()
        parser.feed(source)
        if parser.tags["h1"] != 1:
            fail(f"{path.relative_to(ROOT)} must contain exactly one h1")

        title_match = re.search(r"<title>(.*?)</title>", source, flags=re.DOTALL)
        title = unescape(title_match.group(1).strip()) if title_match else ""
        if not 24 <= len(title) <= 65:
            fail(f"{path.relative_to(ROOT)} title length is {len(title)}, expected 24-65")
        if title in page_titles:
            fail(f"Duplicate documentation title: {title}")
        page_titles.add(title)

        meta_by_name = {item.get("name"): item.get("content") for item in parser.metas if item.get("name")}
        meta_by_property = {item.get("property"): item.get("content") for item in parser.metas if item.get("property")}
        description = meta_by_name.get("description") or ""
        if not 120 <= len(description) <= 165:
            fail(f"{path.relative_to(ROOT)} description length is {len(description)}, expected 120-165")
        for name in ("robots", "googlebot", "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
            if not meta_by_name.get(name):
                fail(f"{path.relative_to(ROOT)} is missing meta name={name}")
        for prop in ("og:title", "og:description", "og:type", "og:url", "og:image"):
            if not meta_by_property.get(prop):
                fail(f"{path.relative_to(ROOT)} is missing meta property={prop}")

        relative_parent = path.parent.relative_to(ROOT).as_posix().strip("/")
        canonical = PUBLIC_URL + relative_parent + "/"
        canonical_link = next((item.get("href") for item in parser.links if item.get("rel") == "canonical"), None)
        if canonical_link != canonical or meta_by_property["og:url"] != canonical:
            fail(f"{path.relative_to(ROOT)} canonical metadata does not match {canonical}")
        if canonical in canonical_urls:
            fail(f"Duplicate documentation canonical URL: {canonical}")
        canonical_urls.add(canonical)

        structured_match = re.search(
            r'<script type="application/ld\+json" id="structuredData">(.*?)</script>',
            source,
            flags=re.DOTALL,
        )
        if not structured_match:
            fail(f"{path.relative_to(ROOT)} is missing JSON-LD")
        structured_text = structured_match.group(1)
        structured = json.loads(structured_text)
        graph_types = {item.get("@type") for item in structured.get("@graph", [])}
        required_types = {"CollectionPage", "ItemList", "BreadcrumbList"} if path == docs_root / "index.html" else {"Article", "BreadcrumbList"}
        if not required_types.issubset(graph_types):
            fail(f"{path.relative_to(ROOT)} structured data is incomplete: {sorted(graph_types)}")
        digest = base64.b64encode(hashlib.sha256(structured_text.encode()).digest()).decode()
        csp_hash = f"sha256-{digest}"
        csp_meta = next(
            (item.get("content") for item in parser.metas if item.get("http-equiv") == "Content-Security-Policy"),
            "",
        )
        if csp_hash not in csp_meta or csp_hash not in headers:
            fail(f"{path.relative_to(ROOT)} structured-data CSP hash is missing or stale")
        if path != docs_root / "index.html":
            if 'class="math-expression" role="math"' not in source or 'class="formula-notation"' not in source:
                fail(f"{path.relative_to(ROOT)} is missing readable mathematical notation")
            required_sections = {
                "overview", "prerequisites", "how-it-works", "formula", "applications",
                "python-implementation", "library-tutorial", "evaluation", "pitfalls",
                "production-checklist", "references", "interactive-lesson", "related",
            }
            missing_sections = sorted(required_sections - set(parser.ids))
            if missing_sections:
                fail(f"{path.relative_to(ROOT)} is missing guide sections: {', '.join(missing_sections)}")
            tutorial = tutorial_by_path[path]
            if parser.tags["pre"] < 2:
                fail(f"{path.relative_to(ROOT)} must include from-scratch and library Python examples")
            if tutorial["library"] not in source or tutorial["reference"] not in source:
                fail(f"{path.relative_to(ROOT)} is missing its practical library tutorial or official reference")
            if source.count('class="tutorial-steps"') != 1 or source.count("pitfall-list") != 1:
                fail(f"{path.relative_to(ROOT)} practical tutorial structure is incomplete")

        for reference in parser.references:
            parsed = urlsplit(reference)
            if parsed.scheme or reference.startswith(("#", "data:")):
                continue
            base = ROOT if parsed.path.startswith("/") else path.parent
            target = (base / parsed.path.lstrip("/")).resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                fail(f"{path.relative_to(ROOT)} references missing local content: {reference}")

    index_parser = AppHTMLParser()
    index_parser.feed((docs_root / "index.html").read_text(encoding="utf-8"))
    guide_links = {
        href for href in index_parser.anchor_hrefs
        if re.fullmatch(r"(?:ml|llm|sorting)/[a-z0-9-]+/", href)
    }
    if len(guide_links) != 40:
        fail(f"Documentation index should link all 40 guides, found {len(guide_links)}")


def check_seo_files() -> None:
    sitemap = ElementTree.parse(ROOT / "sitemap.xml")
    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locations = [item.text for item in sitemap.findall(".//sm:loc", namespace)]
    documentation_urls = {
        PUBLIC_URL + path.parent.relative_to(ROOT).as_posix() + "/"
        for path in (ROOT / "docs").glob("*/*/index.html")
    }
    expected_locations = {PUBLIC_URL, PUBLIC_URL + "docs/", *documentation_urls}
    if len(locations) != 42 or set(locations) != expected_locations:
        fail(f"Sitemap should contain the application, documentation hub, and 40 guides; found {len(locations)} URLs")
    if any("#" in location for location in locations):
        fail("Sitemap must not contain fragment URLs")

    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    expected_sitemap = f"Sitemap: {PUBLIC_URL}sitemap.xml"
    if expected_sitemap not in robots:
        fail("robots.txt does not advertise the canonical sitemap")

    social_path = ROOT / "assets" / "social-card.png"
    if png_dimensions(social_path) != (1200, 630):
        fail("Social preview image must be exactly 1200x630")
    if png_dimensions(ROOT / "assets" / "icon-192.png") != (192, 192):
        fail("192px application icon has incorrect dimensions")
    if png_dimensions(ROOT / "assets" / "icon-512.png") != (512, 512):
        fail("512px application icon has incorrect dimensions")
    if png_dimensions(ROOT / "assets" / "apple-touch-icon.png") != (180, 180):
        fail("Apple touch icon has incorrect dimensions")

    llms = (ROOT / "llms.txt").read_text(encoding="utf-8")
    if PUBLIC_URL not in llms or "## Learning paths" not in llms:
        fail("llms.txt is missing the canonical URL or learning path index")
    if 'content="noindex, follow"' not in (ROOT / "404.html").read_text(encoding="utf-8"):
        fail("404.html must be excluded from search results")


def main() -> int:
    checks = (check_html, check_analytics, check_catalog, check_production_files, check_documentation, check_seo_files)
    for check in checks:
        check()
        print(f"PASS {check.__name__}")
    print("PASS production smoke test")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except AssertionError as error:
        print(f"FAIL {error}", file=sys.stderr)
        raise SystemExit(1)
