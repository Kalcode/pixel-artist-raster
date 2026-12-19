"""Exercise the MCP transport and HTTP bridge without a listening network port."""
import concurrent.futures
import http.client
import json
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import threading
from types import SimpleNamespace
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "studio"))
from bridge import Bridge
import serve
import mcp_server as mcp
from client import invocation


class BridgeTest(unittest.TestCase):
    def setUp(self):
        self.host = "127.0.0.1:8731"
        self.server = SimpleNamespace(host=self.host, bridge=Bridge())
        self.client = "active-tab"
        self.studio = mcp.Studio(launch=False)
        self.addCleanup(self.studio.close)

        # Each connect gets a private in-process HTTP stream. Both ends use real HTTP.
        def connect(connection):
            conn, peer = socket.socketpair()
            conn.settimeout(6)
            connection.sock = conn

            def service():
                with peer:
                    serve.Handler(peer, ("127.0.0.1", 0), self.server)

            threading.Thread(target=service, daemon=True).start()

        patcher = patch.object(http.client.HTTPConnection, "connect", connect)
        patcher.start()
        self.addCleanup(patcher.stop)

    def browser(self, path, body, origin=None, token=serve.TOKEN):
        conn = http.client.HTTPConnection(self.host)
        try:
            headers = {
                "X-Astra": token,
                "Content-Type": "application/json",
                "Origin": origin or "http://" + self.host,
            }
            try:
                conn.request(
                    "POST",
                    "/astra/" + path,
                    json.dumps({"client": self.client, **body}),
                    headers,
                )
            except BrokenPipeError:
                # A rejected header can close the stream before the body is sent.
                # Still require a complete HTTP response and check its status below.
                pass
            r = conn.getresponse()
            return r.status, json.loads(r.read())
        finally:
            conn.close()

    def exchange(self, tool, args, draw):
        with concurrent.futures.ThreadPoolExecutor(max_workers=1) as worker:
            reply = worker.submit(
                mcp.respond,
                dict(
                    id=31, method="tools/call", params={"name": tool, "arguments": args}
                ),
                self.studio,
            )
            code, event = self.browser("poll", {})
            self.assertEqual(code, 200)
            self.assertEqual(event["command"], {"name": tool, "args": args})
            result = draw(event["command"])
            self.assertEqual(
                self.browser("ack", {"id": event["id"], "response": result}),
                (200, {"accepted": True}),
            )
            return reply.result(5)["result"]

    def test_http_roundtrip(self):
        result = self.exchange(
            "astra_open", {}, lambda c: {"image": "QUJD", "project": "Wick"}
        )
        self.assertEqual(result["content"][1]["mimeType"], "image/png")
        self.assertEqual(json.loads(result["content"][0]["text"])["project"], "Wick")
        error = self.exchange("astra_inspect", {}, lambda c: {"error": "busy"})
        self.assertTrue(error["isError"])
        self.assertTrue(self.studio.request("status")["connected"])

    def test_tab_lock_and_expiry(self):
        b = self.server.bridge
        self.assertEqual(b.poll({"client": self.client}, 0), {})
        self.assertEqual(b.poll({"client": "second-tab"}, 0), {"standby": True})
        self.assertIn("error", b.call({"name": "astra_edit"}, 0.001))
        self.assertEqual(b.poll({"client": self.client}, 0), {})
        self.assertFalse(
            b.acknowledge({"client": self.client, "id": "stale"})["accepted"]
        )
        b.poll({"client": "second-tab", "claim": True}, 0)
        self.assertEqual(b.client, "second-tab")
        b.poll({"client": "second-tab", "release": True})
        self.assertFalse(b.connected())

    def test_reject_cross_origin_and_stale_token(self):
        self.assertEqual(
            self.browser("poll", {}, origin="http://wrong.example")[0], 403
        )
        self.assertEqual(self.browser("ack", {}, token="bad")[0], 403)
        self.assertEqual(self.browser("command", {})[0], 403)

    def test_stdio(self):
        requests = [
            {
                "id": 1,
                "method": "initialize",
                "params": {"protocolVersion": "2025-06-18"},
            },
            {"method": "notifications/initialized"},
            {"id": 2, "method": "tools/list"},
            {
                "id": 3,
                "method": "tools/call",
                "params": {"name": "astra_edit", "arguments": {}},
            },
            {"id": 4, "method": "ping"},
        ]
        raw = subprocess.check_output(
            [sys.executable, "studio/mcp_server.py", "--no-open"],
            cwd=ROOT,
            input="".join(json.dumps({"jsonrpc": "2.0", **q}) + "\n" for q in requests),
            text=True,
        )
        hello, tools, error, pong = map(json.loads, raw.splitlines())
        self.assertEqual(hello["result"]["protocolVersion"], "2025-06-18")
        self.assertEqual(len(tools["result"]["tools"]), 7)
        self.assertTrue(error["result"]["isError"])
        self.assertEqual(pong["result"], {})
        self.assertEqual(
            json.loads(invocation("claude")[2])["mcpServers"]["astra"]["command"],
            sys.executable,
        )
        self.assertIn("mcp_servers.astra=", invocation("codex")[2])

    @unittest.skipUnless(shutil.which("node"), "requires Node and jsdom")
    def test_editor_integration(self):
        if subprocess.run(
            ["node", "-e", "require('jsdom')"], cwd=ROOT, capture_output=True
        ).returncode:
            self.skipTest("jsdom is optional")
        node = subprocess.Popen(
            ["node", "tests/bridge.cjs"],
            cwd=ROOT,
            text=True,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
        )

        def invoke(command):
            node.stdin.write(json.dumps(command) + "\n")
            node.stdin.flush()
            return json.loads(node.stdout.readline())

        def send(tool, **args):
            result = self.exchange(tool, args, invoke)
            self.assertNotIn("isError", result, str(result)[:120])
            return json.loads(result["content"][0]["text"])

        try:
            self.assertEqual(send("astra_open")["project"], "Wick")
            option = dict(
                title="Jade",
                note="A test icon",
                palette=["225544", "eeddcc"],
                commands=["Body rect 3 3 9 9 1"],
            )
            state = send(
                "astra_create",
                name="Jade",
                brief="A test sprite",
                size=16,
                options=[option],
            )
            expected = state["expected"]
            state = send(
                "astra_edit",
                expected=expected,
                option=dict(
                    title="Jade", note="Glint", palette=[], commands=["Body dot 4 4 2"]
                ),
            )
            self.assertTrue(
                self.exchange(
                    "astra_edit", dict(expected=expected, option=option), invoke
                )["isError"]
            )
            self.assertEqual(
                send("astra_inspect", pixels=True)["pixels"]["Body"][4][4], "2"
            )
            state = send("astra_animate", action="idle", expected=state["expected"])
            self.assertEqual(state["stage"], "Keyframes")
            for target in ("In-betweens", "Timing", "Polish"):
                state = send(
                    "astra_animate", action="advance", expected=state["expected"]
                )
                self.assertEqual(state["stage"], target)
            self.assertEqual(send("astra_timeline", frame=8)["frame"], 8)
        finally:
            node.stdin.close()
            node.wait(5)
            node.stdout.close()
