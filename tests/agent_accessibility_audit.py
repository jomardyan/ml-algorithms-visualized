"""Run Lighthouse's Agent Accessibility axe rules in headless Edge.

Set AXE_PATH to a local axe-core 4.11.4 build. The system temp folder is also
checked because that is where the audit setup stores the pinned Lighthouse copy.
"""

from __future__ import annotations

import base64
import contextlib
import hashlib
import http.server
import json
import os
import socket
import struct
import subprocess
import tempfile
import threading
import time
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
EDGE_CANDIDATES = (
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
)
AGENT_RULES = (
    "button-name", "input-button-name", "input-image-alt", "label", "link-name",
    "select-name", "document-title", "aria-allowed-attr", "aria-allowed-role",
    "aria-command-name", "aria-conditional-attr", "aria-dialog-name",
    "aria-hidden-body", "aria-hidden-focus", "aria-input-field-name",
    "aria-prohibited-attr", "aria-required-attr", "aria-required-children",
    "aria-required-parent", "aria-roles", "aria-text", "aria-toggle-field-name",
    "aria-tooltip-name", "aria-treeitem-name", "aria-valid-attr",
    "aria-valid-attr-value", "duplicate-id-aria", "definition-list",
    "table-duplicate-name", "tabindex", "autocomplete-valid",
    "presentation-role-conflict", "svg-img-alt",
)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, _format: str, *_args: object) -> None:
        return


def find_axe() -> Path:
    configured = os.environ.get("AXE_PATH")
    candidates = (
        Path(configured) if configured else None,
        Path(tempfile.gettempdir()) / "axe-4.11.4.min.js",
    )
    result = next((path for path in candidates if path and path.exists()), None)
    if result is None:
        raise SystemExit(
            "SKIP axe-core 4.11.4 is unavailable; set AXE_PATH to its local file"
        )
    return result


def available_port() -> int:
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def receive_exact(connection: socket.socket, length: int) -> bytes:
    chunks = []
    remaining = length
    while remaining:
        chunk = connection.recv(remaining)
        if not chunk:
            raise ConnectionError("DevTools WebSocket closed unexpectedly")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


class DevTools:
    def __init__(self, endpoint: str):
        parsed = urlsplit(endpoint)
        self.connection = socket.create_connection((parsed.hostname, parsed.port), timeout=10)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        request = (
            f"GET {parsed.path} HTTP/1.1\r\n"
            f"Host: {parsed.hostname}:{parsed.port}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n"
            "Origin: http://127.0.0.1\r\n\r\n"
        )
        self.connection.sendall(request.encode("ascii"))
        response = b""
        while b"\r\n\r\n" not in response:
            response += self.connection.recv(4096)
        if b" 101 " not in response.split(b"\r\n", 1)[0]:
            raise ConnectionError(f"DevTools WebSocket upgrade failed: {response[:200]!r}")
        expected = base64.b64encode(
            hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()
        )
        if b"sec-websocket-accept: " + expected.lower() not in response.lower():
            raise ConnectionError("DevTools WebSocket returned an invalid accept key")
        self.next_id = 1

    def send_text(self, payload: str) -> None:
        data = payload.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        if len(data) < 126:
            header.append(0x80 | len(data))
        elif len(data) < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", len(data)))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", len(data)))
        header.extend(mask)
        header.extend(byte ^ mask[index % 4] for index, byte in enumerate(data))
        self.connection.sendall(header)

    def receive_text(self) -> str:
        while True:
            first, second = receive_exact(self.connection, 2)
            opcode = first & 0x0F
            length = second & 0x7F
            if length == 126:
                length = struct.unpack("!H", receive_exact(self.connection, 2))[0]
            elif length == 127:
                length = struct.unpack("!Q", receive_exact(self.connection, 8))[0]
            mask = receive_exact(self.connection, 4) if second & 0x80 else None
            payload = receive_exact(self.connection, length)
            if mask:
                payload = bytes(
                    byte ^ mask[index % 4] for index, byte in enumerate(payload)
                )
            if opcode == 0x9:
                self.connection.sendall(bytes([0x8A, len(payload)]) + payload)
                continue
            if opcode == 0x8:
                raise ConnectionError("DevTools WebSocket closed")
            if opcode == 0x1:
                return payload.decode("utf-8")

    def call(self, method: str, params: dict | None = None) -> dict:
        call_id = self.next_id
        self.next_id += 1
        self.send_text(json.dumps({"id": call_id, "method": method, "params": params or {}}))
        while True:
            message = json.loads(self.receive_text())
            if message.get("id") == call_id:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error']}")
                return message["result"]

    def evaluate(self, expression: str, *, await_promise: bool = False):
        result = self.call(
            "Runtime.evaluate",
            {
                "expression": expression,
                "awaitPromise": await_promise,
                "returnByValue": True,
            },
        )
        remote = result["result"]
        if remote.get("subtype") == "error":
            raise RuntimeError(remote.get("description", "JavaScript evaluation failed"))
        if "exceptionDetails" in result:
            raise RuntimeError(str(result["exceptionDetails"]))
        return remote.get("value")

    def close(self) -> None:
        with contextlib.suppress(Exception):
            self.call("Browser.close")
        self.connection.close()


def page_endpoint(port: int, expected_url: str) -> str:
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        try:
            with urlopen(f"http://127.0.0.1:{port}/json", timeout=1) as response:
                targets = json.load(response)
            page = next(
                (
                    target for target in targets
                    if target.get("type") == "page" and target.get("url") == expected_url
                ),
                None,
            )
            if page:
                return page["webSocketDebuggerUrl"]
        except (OSError, ValueError):
            pass
        time.sleep(0.1)
    raise TimeoutError("Headless Edge did not expose the audit page through DevTools")


def main() -> None:
    edge = next((path for path in EDGE_CANDIDATES if path.exists()), None)
    if edge is None:
        raise SystemExit("SKIP Microsoft Edge is not installed")
    axe_source = find_axe().read_text(encoding="utf-8")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    devtools = None
    try:
        page_url = f"http://127.0.0.1:{server.server_address[1]}/#ml/linear-regression"
        debug_port = available_port()
        with tempfile.TemporaryDirectory(
            prefix="algoviz-agent-a11y-",
            ignore_cleanup_errors=True,
        ) as profile:
            subprocess.Popen(
                [
                    str(edge),
                    "--headless=new",
                    "--disable-gpu",
                    "--no-first-run",
                    "--disable-extensions",
                    "--remote-allow-origins=*",
                    f"--remote-debugging-port={debug_port}",
                    f"--user-data-dir={profile}",
                    page_url,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            devtools = DevTools(page_endpoint(debug_port, page_url))
            deadline = time.monotonic() + 10
            while time.monotonic() < deadline:
                ready = devtools.evaluate(
                    "document.readyState === 'complete' && typeof algorithms !== 'undefined'"
                )
                if ready:
                    break
                time.sleep(0.1)
            else:
                raise TimeoutError("Application did not finish rendering")

            devtools.evaluate(axe_source)
            expression = f"""(async () => {{
              const result = await axe.run(document, {{
                runOnly: {{type: 'rule', values: {json.dumps(AGENT_RULES)}}}
              }});
              return result.violations.map(violation => ({{
                id: violation.id,
                targets: violation.nodes.map(node => node.target.join(' '))
              }}));
            }})()"""
            violations = devtools.evaluate(expression, await_promise=True)
    finally:
        if devtools:
            devtools.close()
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)

    if violations:
        raise AssertionError(
            f"{len(violations)} Lighthouse Agent Accessibility violations: "
            + json.dumps(violations)
        )
    print(f"PASS Lighthouse Agent Accessibility: 0 violations across {len(AGENT_RULES)} rules")


if __name__ == "__main__":
    with contextlib.suppress(KeyboardInterrupt):
        main()
