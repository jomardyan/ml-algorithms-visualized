"""Run the complete catalog and theme switcher in headless Microsoft Edge."""

from __future__ import annotations

import contextlib
import http.server
import re
import subprocess
import tempfile
import threading
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]
EDGE_CANDIDATES = (
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
)

PRELUDE = """<script>
window.__smokeErrors = [];
window.addEventListener('error', event => window.__smokeErrors.push(event.message));
window.addEventListener('unhandledrejection', event => window.__smokeErrors.push(String(event.reason)));
window.__smokeReturning = sessionStorage.getItem('algorithms-visualized-smoke-reload') === 'true';
if (!window.__smokeReturning) localStorage.setItem('algorithms-visualized-theme', 'dark');
</script>
"""

AUDIT = """<script>
(async () => {
  try {
  const root = document.documentElement;
  if (!window.__smokeReturning) {
    const darkCss = getComputedStyle(root).getPropertyValue('--bg').trim();
    const darkCanvas = palette.bg;
    document.getElementById('themeToggle').click();
    sessionStorage.setItem('algorithms-visualized-smoke-reload', 'true');
    sessionStorage.setItem('algorithms-visualized-smoke-dark-css', darkCss);
    sessionStorage.setItem('algorithms-visualized-smoke-dark-canvas', darkCanvas);
    sessionStorage.setItem('algorithms-visualized-smoke-first-errors', String(window.__smokeErrors.length));
    location.reload();
    return;
  }
  algorithms.forEach((algorithm, index) => {
    load(index);
    const expectedGuide = `docs/${algorithm.group}/${algorithmSlug(algorithm.name)}/`;
    if (document.getElementById('documentationLink').getAttribute('href') !== expectedGuide) {
      window.__smokeErrors.push(`Documentation link mismatch for ${algorithm.name}`);
    }
    const notation = MATH_NOTATION[algorithm.name];
    if (
      !notation ||
      document.getElementById('algorithmFormula').textContent !== notation.expression ||
      document.getElementById('algorithmNotation').textContent !== notation.explanation
    ) {
      window.__smokeErrors.push(`Mathematical notation mismatch for ${algorithm.name}`);
    }
    setPhase(0);
    setPhase(.5);
    setPhase(1);
  });
  const controllerIds = [
    'animateButton', 'stepBackButton', 'replayButton', 'resetButton',
    'stepForwardButton', 'timeline', 'speedSelect', 'viewCodeButton', 'documentationLink',
    'controls', 'previousButton', 'nextButton'
  ];
  const controlsInPanel = controllerIds.every(id =>
    document.getElementById(id)?.closest('.teaching-panel')
  );
  const installButton = document.getElementById('installButton');
  const installInitiallyHidden = installButton.hidden;
  let installPromptCalled = false;
  const mockInstallPrompt = new Event('beforeinstallprompt', {cancelable: true});
  mockInstallPrompt.prompt = async () => { installPromptCalled = true; };
  mockInstallPrompt.userChoice = Promise.resolve({outcome: 'accepted'});
  window.dispatchEvent(mockInstallPrompt);
  const installBecameAvailable = !installButton.hidden && installButton.dataset.state === 'available';
  installButton.click();
  await new Promise(resolve => setTimeout(resolve, 20));
  const installCompleted =
    installPromptCalled &&
    installButton.hidden &&
    installButton.dataset.state === 'installed';
  document.getElementById('viewCodeButton').click();
  const codeOpened = document.getElementById('codeDialog').open;
  document.getElementById('codeDialogClose').click();
  const lightCss = getComputedStyle(root).getPropertyValue('--bg').trim();
  const themeCssChanged =
    lightCss !== sessionStorage.getItem('algorithms-visualized-smoke-dark-css') &&
    palette.bg !== sessionStorage.getItem('algorithms-visualized-smoke-dark-canvas');
  const errorCount =
    Number(sessionStorage.getItem('algorithms-visualized-smoke-first-errors') || 0) +
    window.__smokeErrors.length;
  document.body.dataset.smokeCount = String(algorithms.length);
  document.body.dataset.smokeErrors = String(errorCount);
  document.body.dataset.smokeTheme = root.dataset.theme;
  document.body.dataset.smokeStored = localStorage.getItem('algorithms-visualized-theme') || '';
  document.body.dataset.smokePersisted = String(root.dataset.theme === 'light');
  document.body.dataset.smokeThemeCss = String(themeCssChanged);
  document.body.dataset.smokeLabel = String(document.getElementById('themeLabel').textContent === 'Dark mode');
  document.body.dataset.smokeInstall = String(
    installInitiallyHidden && installBecameAvailable && installCompleted
  );
  document.body.dataset.smokeOverflow = String(root.scrollWidth - root.clientWidth);
  document.body.dataset.smokeCode = String(codeOpened);
  document.body.dataset.smokeControls = String(controlsInPanel);
  document.body.dataset.smokeCanvas = String(
    document.getElementById('visualCanvas').getBoundingClientRect().width > 0
  );
  document.body.dataset.smokeMath = String(
    Object.keys(MATH_NOTATION).length === algorithms.length &&
    document.getElementById('algorithmNotation').textContent.length > 0
  );
  } catch (error) {
    document.body.dataset.smokeFatal = String(error?.stack || error);
  }
})();
</script>
"""


class SmokeHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, _format: str, *_args: object) -> None:
        return

    def do_GET(self) -> None:  # noqa: N802 - required by BaseHTTPRequestHandler
        route = urlsplit(self.path)
        if route.path in ("", "/") and route.query == "smoke=1":
            html = (ROOT / "index.html").read_text(encoding="utf-8")
            html = re.sub(r'\s*<meta http-equiv="Content-Security-Policy"[^>]*>', "", html)
            html = html.replace(
                '<script src="assets/js/theme-init.js"></script>',
                PRELUDE + '<script src="assets/js/theme-init.js"></script>',
            )
            html = html.replace("</body>", AUDIT + "</body>")
            payload = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()


def attribute(dom: str, name: str) -> str:
    match = re.search(rf'data-{re.escape(name)}="([^"]*)"', dom)
    if not match:
        raise AssertionError(f"Browser result is missing data-{name}")
    return match.group(1)


def run_viewport(edge: Path, port: int, width: int, height: int) -> None:
    with tempfile.TemporaryDirectory(prefix="algoviz-edge-") as profile:
        result = subprocess.run(
            [
                str(edge),
                "--headless",
                "--disable-gpu",
                "--no-first-run",
                "--disable-extensions",
                f"--user-data-dir={profile}",
                f"--window-size={width},{height}",
                "--virtual-time-budget=5000",
                "--dump-dom",
                f"http://127.0.0.1:{port}/?smoke=1#ml/linear-regression",
            ],
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
    dom = result.stdout
    fatal = re.search(r'data-smoke-fatal="([^"]*)"', dom)
    if fatal:
        raise AssertionError(f"{width}x{height}: browser audit failed: {fatal.group(1)}")
    expected = {
        "smoke-count": "40",
        "smoke-errors": "0",
        "smoke-theme": "light",
        "smoke-stored": "light",
        "smoke-persisted": "true",
        "smoke-theme-css": "true",
        "smoke-label": "true",
        "smoke-install": "true",
        "smoke-code": "true",
        "smoke-controls": "true",
        "smoke-canvas": "true",
        "smoke-math": "true",
    }
    for name, value in expected.items():
        actual = attribute(dom, name)
        if actual != value:
            raise AssertionError(f"{width}x{height}: data-{name} was {actual!r}, expected {value!r}")
    overflow = int(attribute(dom, "smoke-overflow"))
    if overflow > 1:
        raise AssertionError(f"{width}x{height}: horizontal overflow is {overflow}px")
    print(f"PASS browser {width}x{height}, all 40 algorithms, dark-to-light theme, overflow {overflow}px")


def run_csp_page(edge: Path, port: int) -> None:
    with tempfile.TemporaryDirectory(prefix="algoviz-csp-") as profile:
        result = subprocess.run(
            [
                str(edge),
                "--headless",
                "--disable-gpu",
                "--no-first-run",
                "--disable-extensions",
                f"--user-data-dir={profile}",
                "--window-size=1280,900",
                "--virtual-time-budget=8000",
                "--dump-dom",
                f"http://127.0.0.1:{port}/#ml/backpropagation",
            ],
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
    dom = result.stdout
    if 'class="nav-button' not in dom or '<h2 id="algorithmTitle">Backpropagation</h2>' not in dom:
        raise AssertionError("Production CSP prevented the application from rendering")
    if 'type="application/ld+json"' not in dom:
        raise AssertionError("Structured data is missing from the production DOM")
    state_match = re.search(r'data-service-worker="([^"]+)"', dom)
    state = state_match.group(1) if state_match else "missing"
    if state not in {"ready", "installing"}:
        raise AssertionError(
            f"Service worker did not register on the production page; state={state}"
        )
    print(
        "PASS production CSP, application scripts, JSON-LD, "
        f"and service worker registration ({state})"
    )


def run_documentation_pages(edge: Path, port: int) -> None:
    cases = (
        ("docs/", "Algorithm documentation", "CollectionPage"),
        ("docs/ml/linear-regression/", "Linear Regression tutorial", "Article"),
        ("docs/llm/causal-self-attention/", "Causal Self-Attention tutorial", "Article"),
        ("docs/sorting/quick-sort/", "Quick Sort tutorial", "Article"),
    )
    with tempfile.TemporaryDirectory(prefix="algoviz-docs-") as profile:
        for route, heading, schema_type in cases:
            result = subprocess.run(
                [
                    str(edge),
                    "--headless",
                    "--disable-gpu",
                    "--no-first-run",
                    "--disable-extensions",
                    f"--user-data-dir={profile}",
                    "--window-size=1280,900",
                    "--dump-dom",
                    f"http://127.0.0.1:{port}/{route}",
                ],
                check=True,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=30,
            )
            dom = result.stdout
            if f"<h1>{heading}</h1>" not in dom:
                raise AssertionError(f"Documentation page did not render: {route}")
            if f'"@type": "{schema_type}"' not in dom:
                raise AssertionError(f"Documentation structured data is missing {schema_type}: {route}")
            if 'rel="canonical"' not in dom or 'name="description"' not in dom:
                raise AssertionError(f"Documentation SEO metadata is incomplete: {route}")
            if route != "docs/":
                for section_id in ("library-tutorial", "evaluation", "pitfalls", "references"):
                    if f'id="{section_id}"' not in dom:
                        raise AssertionError(f"Documentation tutorial section is missing {section_id}: {route}")
                if dom.count("<pre>") < 2:
                    raise AssertionError(f"Documentation needs two Python learning paths: {route}")
    print("PASS documentation hub and representative ML, LLM, and sorting guides")


def main() -> None:
    edge = next((path for path in EDGE_CANDIDATES if path.exists()), None)
    if edge is None:
        raise SystemExit("SKIP Microsoft Edge is not installed")

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), SmokeHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        port = server.server_address[1]
        run_viewport(edge, port, 1440, 1000)
        run_viewport(edge, port, 390, 844)
        run_csp_page(edge, port)
        run_documentation_pages(edge, port)
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
    print("PASS browser smoke test")


if __name__ == "__main__":
    with contextlib.suppress(KeyboardInterrupt):
        main()
