"""Decode tagged timelines and compare export timing with all three original clips."""
import json
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ClipTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node needed for client export")
    def test_named_clips(self):
        sources = [json.loads((ROOT / "showcase/wick/008/sprite.json").read_text())]
        sources.extend(
            row["art"]
            for row in json.loads((ROOT / "showcase/wick-clips.json").read_text())
        )
        target = [(0, 7, "Idle"), (8, 15, "Scuttle"), (16, 23, "Snap")]
        delays = [f["ms"] for s in sources for f in s["frames"]]
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["node", "demo/export_clips.cjs", tmp], cwd=ROOT, check=True)
            for name in ["Wick.aseprite", "Wick.gif", "Wick.json"]:
                self.assertEqual(
                    (Path(tmp) / name).read_bytes(),
                    (ROOT / "showcase" / name).read_bytes(),
                )
            data = (Path(tmp) / "Wick.aseprite").read_bytes()
            meta = json.loads((Path(tmp) / "Wick.json").read_text())
            self.assertEqual(
                [(o["from"], o["to"], o["name"]) for o in meta["tags"]], target
            )
            self.assertEqual([f["ms"] for f in meta["frames"]], delays)
            self.assertEqual(struct.unpack_from("<IHH", data), (len(data), 0xA5E0, 24))
            pos = 128
            parsed = []
            for delay in delays:
                size, magic, n, ms = struct.unpack_from("<I3H", data, pos)
                self.assertEqual((magic, ms), (0xF1FA, delay))
                end = pos + size
                pos += 16
                layers = 0
                for j in range(n):
                    length, kind = struct.unpack_from("<IH", data, pos)
                    if kind == 0x2005:
                        layers += 1
                    if kind == 0x2018:
                        count = struct.unpack_from("<H", data, pos + 6)[0]
                        start = pos + 16
                        for _ in range(count):
                            first, last, direction, repeat = struct.unpack_from(
                                "<HHBH", data, start
                            )
                            self.assertEqual((direction, repeat), (0, 0))
                            name_len = struct.unpack_from("<H", data, start + 17)[0]
                            start += 19
                            parsed.append(
                                (first, last, data[start : start + name_len].decode())
                            )
                            start += name_len
                        self.assertEqual(start, pos + length)
                    pos += length
                self.assertEqual(layers, 5)
                self.assertEqual(pos, end)
            self.assertEqual(pos, len(data))
            self.assertEqual(parsed, target)
            times = subprocess.check_output(
                ["magick", "identify", "-format", "%T ", str(Path(tmp) / "Wick.gif")]
            ).split()
            self.assertEqual([int(t) * 10 for t in times], delays)
