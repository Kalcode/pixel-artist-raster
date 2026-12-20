import io
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "studio"))
sys.path.insert(0, str(ROOT / "skills/astra/scripts"))
import build, serve, pixel


class StudioWeb(unittest.TestCase):
    def test_current_bundle(self):
        self.assertEqual((ROOT / "index.html").read_text(), build.page())
        self.assertNotIn(serve.TOKEN, build.page())

    def test_provider(self):
        def fake(cmd, **kwargs):
            self.assertIn("read-only", cmd)
            self.assertIn("--ephemeral", cmd)
            self.assertIn("--ignore-user-config", cmd)
            self.assertIn("--image", cmd)
            self.assertIn("a jade robot", kwargs["input"])
            self.assertNotIn("a jade robot", cmd)
            path = Path(cmd[cmd.index("--output-last-message") + 1])
            path.write_text('{"options":[]}')
            return subprocess.CompletedProcess(cmd, 0)

        import base64

        image = (ROOT / "showcase/moon/006/export/frame-00.png").read_bytes()
        with patch.object(
            serve.shutil, "which", return_value="/bin/codex"
        ), patch.object(serve.subprocess, "run", side_effect=fake):
            self.assertEqual(
                serve.generate(
                    dict(
                        prompt="You are Raster, a pixel artist. Draw a jade robot",
                        image=base64.b64encode(image).decode(),
                    )
                ),
                {"options": []},
            )
        with self.assertRaises(ValueError):
            serve.generate(dict(prompt="invalid"))

    def test_local_route(self):
        from email.message import Message
        from types import SimpleNamespace

        request = serve.Handler.__new__(serve.Handler)
        request.server = SimpleNamespace(host="127.0.0.1:8731")
        request.headers = Message()
        request.headers["Origin"] = "http://127.0.0.1:8731"
        request.headers["Host"] = "127.0.0.1:8731"
        request.headers["Content-Type"] = "application/json"
        request.headers["Content-Length"] = "2"
        request.rfile = io.BytesIO(b"{}")
        request.path = "/generate"
        results = []
        request.reply = lambda status, obj: results.append(status)
        request.do_POST()
        request.headers["X-Astra"] = serve.TOKEN
        with patch.object(serve, "generate", return_value={}):
            request.do_POST()
        request.headers.replace_header("Origin", "http://example.com")
        request.do_POST()
        self.assertEqual(results, [403, 200, 403])

    @unittest.skipUnless(
        shutil.which("node"), "Node is needed for browser export tests"
    )
    def test_browser_exports(self):
        code = "\n".join(
            (ROOT / "studio" / name).read_text()
            for name in ["art.js", "formats.js", "artist.js"]
        )
        code += """
const fs=require('fs'), art=JSON.parse(fs.readFileSync('sprite.json'));
fs.writeFileSync('out.gif',gifFile(art));
fs.writeFileSync('out.aseprite',aseFile(art));
const p={brief:'Robot',head:0,versions:[{art:kit('robot',32,1,3)}]};
const options=[{title:'Hop',note:'Bounce',palette:[],commands:['timing 240 120 200','@1 Body shift 0 -1','@2 Dot dot 0 0 1']}];
const a=decode({options},p,3,'wave')[0].art;
if(a.frames[1].ms!==120||a.frames[1].layers.Body[6]!==a.frames[0].layers.Body[7]||a.frames[2].layers.Dot[0][0]!=='1')throw Error('wrong timing or pose');
"""
        path = ROOT / "showcase/wick/008/sprite.json"
        art = json.loads(path.read_text())
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            shutil.copy(path, d / "sprite.json")
            subprocess.run(["node", "-"], input=code, text=True, cwd=d, check=True)
            decoded = subprocess.check_output(
                ["magick", str(d / "out.gif"), "-coalesce", "-depth", "8", "rgba:-"]
            )
            expected = b"".join(
                pixel.rgba(pixel.flat(art, i), art["palette"]) for i in range(8)
            )
            self.assertEqual(decoded, expected)
            times = subprocess.check_output(
                ["magick", "identify", "-format", "%T ", str(d / "out.gif")]
            ).split()
            self.assertEqual(
                [int(t) * 10 for t in times], [f["ms"] for f in art["frames"]]
            )
            b = (d / "out.aseprite").read_bytes()
            self.assertEqual(
                struct.unpack_from("<I5H", b), (len(b), 0xA5E0, 8, 48, 48, 32)
            )
            pos = 128
            names = []
            for frame in art["frames"]:
                size, magic, n, ms = struct.unpack_from("<IHHH", b, pos)
                self.assertEqual((magic, ms), (0xF1FA, frame["ms"]))
                end = pos + size
                pos += 16
                count = 0
                for _ in range(n):
                    length, kind = struct.unpack_from("<IH", b, pos)
                    if kind == 0x2004:
                        names.append(b[pos + 24 : pos + length].decode())
                    if kind == 0x2005:
                        idx, x, y, alpha, encoding = struct.unpack_from(
                            "<HhhBH", b, pos + 6
                        )
                        self.assertEqual(
                            (idx, x, y, alpha, encoding), (count, 0, 0, 255, 0)
                        )
                        source = pixel.Grid(48, 48, frame["layers"][names[idx]])
                        self.assertEqual(
                            b[pos + 26 : pos + length],
                            pixel.rgba(source, art["palette"]),
                        )
                        count += 1
                    pos += length
                self.assertEqual(pos, end)
                self.assertEqual(count, len(frame["layers"]))
            self.assertEqual(len(b), pos)
