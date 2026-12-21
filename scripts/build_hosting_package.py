"""Build a validated, hosting-ready archive for Algorithms Visualized."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

from generate_docs import document_csp, generate_site_docs


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUTPUT_ROOT = ROOT / "dist"
APACHE_TEMPLATE = ROOT / "hosting" / "apache" / ".htaccess.template"

PUBLIC_FILES = (
    "_headers",
    "404.html",
    "browserconfig.xml",
    "humans.txt",
    "index.html",
    "llms.txt",
    "manifest.webmanifest",
    "robots.txt",
    "service-worker.js",
    "sitemap.xml",
)
PUBLIC_DIRECTORIES = ("assets", "docs", "lolisoft", "ga4")
FORBIDDEN_PACKAGE_NAMES = {
    ".git",
    ".github",
    ".vscode",
    "__pycache__",
    "dist",
    "hosting",
    "scripts",
    "tests",
    "scratch_bucket_sort",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Create an unpacked document root and ZIP ready for web hosting."
    )
    parser.add_argument(
        "--output-root",
        type=Path,
        default=DEFAULT_OUTPUT_ROOT,
        help="Directory that will receive the package (default: ./dist).",
    )
    parser.add_argument(
        "--skip-regenerate",
        action="store_true",
        help="Package the current generated documentation without rebuilding it.",
    )
    parser.add_argument(
        "--skip-tests",
        action="store_true",
        help="Skip the production smoke test before packaging.",
    )
    return parser.parse_args()


def load_site_config() -> dict[str, str]:
    config = json.loads((ROOT / "seo.config.json").read_text(encoding="utf-8"))
    public_url = config.get("public_url", "")
    parsed = urlsplit(public_url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("seo.config.json public_url must be an absolute HTTPS URL")
    if not public_url.endswith("/"):
        raise ValueError("seo.config.json public_url must end with '/'")
    return config


def package_name(public_url: str) -> str:
    hostname = urlsplit(public_url).hostname or "website"
    return re.sub(r"[^a-z0-9.-]+", "-", hostname.lower()).strip(".-")


def run_production_checks() -> None:
    result = subprocess.run(
        [sys.executable, "-B", str(ROOT / "tests" / "smoke_test.py")],
        cwd=ROOT,
        check=False,
    )
    if result.returncode:
        raise RuntimeError("Production checks failed; the hosting package was not created")


def global_security_headers() -> list[tuple[str, str]]:
    lines = (ROOT / "_headers").read_text(encoding="utf-8").splitlines()
    try:
        start = lines.index("/*") + 1
    except ValueError as error:
        raise ValueError("_headers is missing its global /* section") from error

    headers: list[tuple[str, str]] = []
    for line in lines[start:]:
        if not line.strip():
            break
        if not line.startswith((" ", "\t")) or ":" not in line:
            break
        name, value = line.strip().split(":", 1)
        headers.append((name.strip(), value.strip()))
    # Apache uses one document policy with all JSON-LD hashes. A narrower
    # override in ga4/.htaccess governs the analytics frame.
    hashes = re.findall(r"'(sha256-[A-Za-z0-9+/=]+)'", "\n".join(lines))
    if not hashes:
        raise ValueError("_headers is missing the document CSP hashes")
    headers.append(("Content-Security-Policy", document_csp(hashes)))
    headers.append(("X-Frame-Options", "DENY"))
    return headers


def build_htaccess() -> str:
    template = APACHE_TEMPLATE.read_text(encoding="utf-8")
    apache_headers = "\n".join(
        f'  Header always set {name} "{value}"'
        for name, value in global_security_headers()
    )
    return template.replace("{{SECURITY_HEADERS}}", apache_headers)


def copy_public_site(destination: Path) -> None:
    for relative in PUBLIC_FILES:
        source = ROOT / relative
        if not source.is_file():
            raise FileNotFoundError(f"Required public file is missing: {relative}")
        shutil.copy2(source, destination / relative)

    for relative in PUBLIC_DIRECTORIES:
        source = ROOT / relative
        if not source.is_dir():
            raise FileNotFoundError(f"Required public directory is missing: {relative}")
        shutil.copytree(source, destination / relative)

    (destination / ".htaccess").write_text(build_htaccess(), encoding="utf-8")


def validate_package(package_root: Path, public_url: str) -> dict[str, int]:
    top_level = {item.name for item in package_root.iterdir()}
    required = {*PUBLIC_FILES, *PUBLIC_DIRECTORIES, ".htaccess"}
    missing = sorted(required - top_level)
    if missing:
        raise ValueError(f"Package is missing required content: {', '.join(missing)}")

    forbidden = sorted(top_level & FORBIDDEN_PACKAGE_NAMES)
    if forbidden:
        raise ValueError(f"Development-only content leaked into package: {', '.join(forbidden)}")

    symlinks = [path for path in package_root.rglob("*") if path.is_symlink()]
    if symlinks:
        raise ValueError(f"Package contains unsupported symbolic links: {symlinks[0]}")

    for asset in (".htaccess", "analytics.js", "frame.html", "frame.js", "consent.css"):
        if not (package_root / "ga4" / asset).is_file():
            raise ValueError(f"Incomplete analytics package, missing ga4/{asset}")

    guide_pages = list((package_root / "docs").glob("*/*/index.html"))
    if len(guide_pages) != 40:
        raise ValueError(f"Expected 40 generated guide pages, found {len(guide_pages)}")

    namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    sitemap = ElementTree.parse(package_root / "sitemap.xml")
    locations = [
        node.text or ""
        for node in sitemap.findall(".//sm:loc", namespace)
    ]
    if len(locations) != 42 or any(not url.startswith(public_url) for url in locations):
        raise ValueError("Packaged sitemap must contain 42 canonical URLs on the configured domain")

    if public_url not in (package_root / "index.html").read_text(encoding="utf-8"):
        raise ValueError("Packaged home page does not contain the configured canonical URL")
    if f"Sitemap: {public_url}sitemap.xml" not in (
        package_root / "robots.txt"
    ).read_text(encoding="utf-8"):
        raise ValueError("Packaged robots.txt does not advertise the canonical sitemap")

    # The page policy blocks network access, but a worker with that same
    # policy cannot install because cache.addAll() fetches the app shell.
    apache = (package_root / ".htaccess").read_text(encoding="utf-8")
    page_headers, _, worker_section = apache.partition('<Files "service-worker.js">')
    worker_headers = worker_section.partition("</Files>")[0]
    if "connect-src 'none'" not in page_headers or "connect-src 'self';" not in worker_headers:
        raise ValueError("Check the separate page and offline worker connection policies")

    files = [path for path in package_root.rglob("*") if path.is_file()]
    return {
        "file_count": len(files),
        "total_bytes": sum(path.stat().st_size for path in files),
        "guide_count": len(guide_pages),
        "sitemap_url_count": len(locations),
    }


def create_zip(package_root: Path, archive_path: Path) -> None:
    temporary_archive = archive_path.with_suffix(archive_path.suffix + ".tmp")
    temporary_archive.unlink(missing_ok=True)
    with zipfile.ZipFile(
        temporary_archive,
        mode="w",
        compression=zipfile.ZIP_DEFLATED,
        compresslevel=9,
    ) as archive:
        for path in sorted(package_root.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(package_root).as_posix())
    temporary_archive.replace(archive_path)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def replace_directory(source: Path, destination: Path, output_root: Path) -> None:
    resolved_output = output_root.resolve()
    resolved_destination = destination.resolve()
    if resolved_destination.parent != resolved_output or resolved_destination == ROOT.resolve():
        raise ValueError("Refusing to replace a package directory outside the selected output root")
    if destination.exists():
        shutil.rmtree(destination)
    source.replace(destination)


def build() -> tuple[Path, Path, Path, dict[str, object]]:
    args = parse_args()
    config = load_site_config()
    public_url = config["public_url"]
    name = package_name(public_url)
    output_root = args.output_root.expanduser().resolve()
    if output_root == ROOT.resolve():
        raise ValueError("The output root cannot be the repository root")
    output_root.mkdir(parents=True, exist_ok=True)

    if not args.skip_regenerate:
        count = generate_site_docs()
        print(f"Regenerated {count} documentation guides and sitemap.xml")
    if not args.skip_tests:
        run_production_checks()

    temporary_root = Path(tempfile.mkdtemp(prefix=".hosting-build-", dir=output_root))
    staging = temporary_root / name
    staging.mkdir()
    package_directory = output_root / name
    archive_path = output_root / f"{name}-hosting.zip"
    checksum_path = output_root / f"{archive_path.name}.sha256"
    manifest_path = output_root / f"{name}-hosting-manifest.json"

    try:
        copy_public_site(staging)
        metrics = validate_package(staging, public_url)
        replace_directory(staging, package_directory, output_root)
    finally:
        if temporary_root.exists():
            shutil.rmtree(temporary_root)

    create_zip(package_directory, archive_path)
    archive_hash = sha256(archive_path)
    checksum_path.write_text(f"{archive_hash}  {archive_path.name}\n", encoding="utf-8")

    manifest: dict[str, object] = {
        "site": "Algorithms Visualized",
        "public_url": public_url,
        "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "package_directory": package_directory.name,
        "archive": archive_path.name,
        "archive_sha256": archive_hash,
        **metrics,
    }
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    return package_directory, archive_path, checksum_path, manifest


def main() -> None:
    package_directory, archive_path, checksum_path, manifest = build()
    print(f"Hosting directory: {package_directory}")
    print(f"Upload archive:    {archive_path}")
    print(f"SHA-256 file:      {checksum_path}")
    print(
        "Validated "
        f"{manifest['file_count']} files, {manifest['guide_count']} guides, "
        f"{manifest['sitemap_url_count']} sitemap URLs "
        f"({manifest['total_bytes']} bytes before ZIP compression)"
    )


if __name__ == "__main__":
    main()
