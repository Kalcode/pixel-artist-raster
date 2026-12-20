"""Serve Raster on loopback. Codex receives only a drawing brief and optional proof."""
import argparse
import base64
import json
import secrets
import shutil
import subprocess
import tempfile
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from build import page, ROOT
from bridge import Bridge

TOKEN = secrets.token_urlsafe(32)
LOCK = threading.BoundedSemaphore(1)
STRINGS = {"type": "array", "items": {"type": "string"}}
SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["options"],
    "properties": {
        "options": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["title", "note", "palette", "commands"],
                "properties": {
                    "title": {"type": "string"},
                    "note": {"type": "string"},
                    "palette": STRINGS,
                    "commands": STRINGS,
                },
            },
        }
    },
}
GUIDE = (
    (ROOT / "skills/astra/references/studio.md")
    .read_text()
    .split("## Study sources")[0]
)


def generate(payload):
    prompt = payload.get("prompt", "")
    if (
        not isinstance(prompt, str)
        or not prompt.startswith("You are Raster, a pixel artist.")
        or len(prompt) > 180000
    ):
        raise ValueError("Expected a studio prompt.")
    binary = shutil.which("codex")
    if not binary:
        raise RuntimeError(
            "Codex CLI was not found on PATH. Use chat handoff or the offline kit."
        )
    with tempfile.TemporaryDirectory(prefix="astra-") as directory:
        work = Path(directory)
        schema = work / "schema.json"
        schema.write_text(json.dumps(SCHEMA))
        out = work / "answer.json"
        cmd = [
            binary,
            "exec",
            "--ignore-user-config",
            "--ephemeral",
            "--skip-git-repo-check",
            "--sandbox",
            "read-only",
            "--output-schema",
            str(schema),
            "--output-last-message",
            str(out),
        ]
        if payload.get("image"):
            raw = base64.b64decode(payload["image"], validate=True)
            if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError("Expected a PNG preview.")
            image = work / "preview.png"
            image.write_bytes(raw)
            cmd.extend(["--image", str(image)])
        cmd.append("-")
        result = subprocess.run(
            cmd,
            cwd=work,
            input="Use no tools. Return art data only.\n" + GUIDE + "\n" + prompt,
            text=True,
            capture_output=True,
            timeout=240,
        )
        if result.returncode or not out.exists():
            raise RuntimeError(
                "Codex did not return a drawing. Check the CLI login, connection and version, or use chat handoff."
            )
        return json.loads(out.read_text())


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, obj, html=False):
        data = (obj if html else json.dumps(obj)).encode()
        self.send_response(status)
        self.send_header(
            "Content-Type",
            ("text/html" if html else "application/json") + "; charset=utf-8",
        )
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src blob: data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
        )
        self.end_headers()
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get("Host") == self.server.host

    def log_message(self, fmt, *args):
        if not getattr(self, "path", "").startswith("/astra/"):
            super().log_message(fmt, *args)

    def do_GET(self):
        if (
            self.valid_host()
            and self.path == "/astra/status"
            and self.headers.get("X-Astra-Client") == "mcp"
            and not self.headers.get("Origin")
        ):
            return self.reply(
                200,
                {
                    "studio": 1,
                    "token": TOKEN,
                    "connected": self.server.bridge.connected(),
                },
            )

        if self.valid_host() and self.path in ("/", "/index.html"):
            return self.reply(200, self.server.html, True)
        self.reply(404, {"error": "Unknown path."})

    def do_POST(self):
        if (
            self.path
            not in ("/generate", "/astra/poll", "/astra/ack", "/astra/command")
            or not self.valid_host()
            or (
                self.headers.get("Origin") != "http://" + self.server.host
                if self.path != "/astra/command"
                else self.headers.get("Origin") is not None
                or self.headers.get("X-Astra-Client") != "mcp"
            )
            or self.headers.get_content_type() != "application/json"
            or not secrets.compare_digest(
                self.headers.get("X-Astra", "").encode(), TOKEN.encode()
            )
        ):
            return self.reply(403, {"error": "Reload the local studio and try again."})
        if self.path.startswith("/astra/"):
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if not 0 < length <= 4000000:
                    raise ValueError()
                data = json.loads(self.rfile.read(length))
                if not isinstance(data, dict):
                    raise ValueError()
                bridge = self.server.bridge
                fn = {
                    "/astra/poll": bridge.poll,
                    "/astra/ack": bridge.acknowledge,
                    "/astra/command": bridge.call,
                }[self.path]
                return self.reply(200, fn(data))
            except (ValueError, TypeError):
                return self.reply(400, {"error": "Invalid studio request."})
            except (ConnectionError, TimeoutError):
                return
        if not LOCK.acquire(blocking=False):
            return self.reply(
                409, {"error": "Another drawing is still running. Try again shortly."}
            )
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length < 1500000:
                raise ValueError("Request too large or empty.")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("Bad request.")
            self.reply(200, generate(data))
        except (ValueError, TypeError):
            self.reply(400, {"error": "Invalid request or model response."})
        except subprocess.TimeoutExpired:
            self.reply(504, {"error": "Codex timed out. Your last version is safe."})
        except RuntimeError as e:
            self.reply(502, {"error": str(e)})
        except OSError:
            self.reply(502, {"error": "Could not start or read Codex."})
        finally:
            LOCK.release()


def create_server(port):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    httpd.host = "127.0.0.1:" + str(httpd.server_port)
    httpd.bridge = Bridge()
    httpd.html = page(TOKEN)
    return httpd


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8731)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()
    try:
        httpd = create_server(args.port)
    except OSError as e:
        raise SystemExit(
            f"Local server unavailable ({e}). Open index.html for the offline studio."
        )
    with httpd:
        url = "http://" + httpd.host + "/"
        print("Raster is running at", url, " • Ctrl+C to stop", flush=True)
        if not args.no_open:
            webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
