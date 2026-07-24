"""Update every canonical SEO reference after changing the public site URL."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

from generate_docs import generate_site_docs


ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = ROOT / "seo.config.json"
URL_FILES = (
    ROOT / "index.html",
    ROOT / "manifest.webmanifest",
    ROOT / "robots.txt",
    ROOT / "sitemap.xml",
    ROOT / "llms.txt",
    ROOT / "README.md",
)


def normalized_url(value: str) -> str:
    value = value.strip()
    parsed = urlsplit(value)
    if parsed.scheme != "https" or not parsed.netloc or parsed.query or parsed.fragment:
        raise ValueError("Public URL must be an absolute HTTPS URL without a query or fragment")
    return value if value.endswith("/") else value + "/"


def structured_data_hash(html: str) -> str:
    match = re.search(
        r'<script type="application/ld\+json" id="structuredData">(.*?)</script>',
        html,
        flags=re.DOTALL,
    )
    if not match:
        raise ValueError("Could not find the structured-data JSON-LD block")
    json.loads(match.group(1))
    digest = hashlib.sha256(match.group(1).encode()).digest()
    return "sha256-" + base64.b64encode(digest).decode()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("public_url", help="Canonical deployment URL, for example https://example.com/app/")
    args = parser.parse_args()
    new_url = normalized_url(args.public_url)

    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    old_url = normalized_url(config["public_url"])
    today = date.today().isoformat()

    for path in URL_FILES:
        source = path.read_text(encoding="utf-8")
        source = source.replace(old_url, new_url)
        if path.name == "sitemap.xml":
            source = re.sub(r"<lastmod>\d{4}-\d{2}-\d{2}</lastmod>", f"<lastmod>{today}</lastmod>", source)
        path.write_text(source, encoding="utf-8")

    html_path = ROOT / "index.html"
    html = html_path.read_text(encoding="utf-8")
    new_hash = structured_data_hash(html)
    hash_pattern = r"sha256-[A-Za-z0-9+/]{43}="
    html = re.sub(hash_pattern, new_hash, html)
    html_path.write_text(html, encoding="utf-8")

    config["public_url"] = new_url
    config["last_modified"] = today
    CONFIG_PATH.write_text(json.dumps(config, indent=2) + "\n", encoding="utf-8")
    documentation_count = generate_site_docs()
    print(f"SEO public URL updated: {old_url} -> {new_url}")
    print(f"JSON-LD CSP hash updated: {new_hash}")
    print(f"Regenerated {documentation_count} documentation pages and sitemap entries")
    print("Run: python tests/smoke_test.py")


if __name__ == "__main__":
    main()
