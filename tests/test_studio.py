import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills/astra/scripts"))
sys.path.insert(0, str(ROOT / "demo"))
import astra
import pixel as px
import tutorials
import wick


def parse_ase(path):
    """Read the emitted subset independently, including zlib cels."""
    data = path.read_bytes()
    size, magic, count, w, h, depth = struct.unpack_from("<I5H", data)
    assert (size, magic, depth) == (len(data), 0xA5E0, 32)
    pos = 128
    layers = []
    frames = []
    for i in range(count):
        length, magic, n, ms = struct.unpack_from("<IHHH", data, pos)
        assert magic == 0xF1FA
        end = pos + length
        pos += 16
        cels = {}
        for _ in range(n):
            size, kind = struct.unpack_from("<IH", data, pos)
            body = data[pos + 6 : pos + size]
            if kind == 0x2004:
                assert i == 0
                name_len = struct.unpack_from("<H", body, 16)[0]
                layers.append(body[18 : 18 + name_len].decode())
            elif kind == 0x2005:
                layer, x, y, opacity, encoding = struct.unpack_from("<HhhBH", body)
                assert (x, y, opacity, encoding) == (0, 0, 255, 2)
                assert struct.unpack_from("<HH", body, 16) == (w, h)
                cels[layers[layer]] = zlib.decompress(body[20:])
            elif kind == 0x2019:
                assert len(body) == 20 + 6 * struct.unpack_from("<I", body)[0]
            else:
                raise AssertionError(kind)
            pos += size
        assert pos == end
        frames.append((ms, cels))
    assert pos == len(data)
    return w, h, frames


class Studio(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.s = wick.final_loop()

    def test_shapes(self):
        g = px.Grid(5, 5).line(0, 0, 4, 4, "1").fill(4, 0, "2")
        self.assertEqual(g.data()[2], "..122")
        self.assertEqual(g.select(1, 2, 3, 1, True).data(), ["21."])
        g.paint(px.Grid(5, 5).at(3, 2, "1"), {"2": "3"})
        self.assertEqual(g.data()[2], "..132")
        self.assertEqual(g.rect(-1, -1, 2, 2, "4").get(0, 0), "4")

    def test_ase_layers(self):
        path = self.root / "result.aseprite"
        px.ase(path, self.s)
        w, h, frames = parse_ase(path)
        self.assertEqual([w, h], self.s["size"])
        self.assertEqual(len(frames), 8)
        for (ms, cels), f in zip(frames, self.s["frames"]):
            self.assertEqual(f["ms"], ms)
            self.assertEqual(list(f["layers"]), list(cels))
            for name, rows in f["layers"].items():
                self.assertEqual(
                    cels[name], px.rgba(px.Grid(w, h, rows), self.s["palette"])
                )

    def test_sheet_gif_png(self):
        px.export(self.s, self.root)
        colors = self.s["palette"]
        frames = [px.rgba(px.flat(self.s, i), colors) for i in range(8)]
        path = self.root / "idle-1x.gif"
        decoded = subprocess.check_output(
            ["magick", str(path), "-coalesce", "-depth", "8", "rgba:-"]
        )
        expected = b"".join(frames)
        self.assertEqual(len(decoded), len(expected))
        for p in range(0, len(expected), 4):
            self.assertEqual(decoded[p + 3], expected[p + 3])
            if expected[p + 3]:
                self.assertEqual(decoded[p : p + 4], expected[p : p + 4])
        times = subprocess.check_output(
            ["magick", "identify", "-format", "%T ", str(path)]
        ).split()
        self.assertEqual(
            [int(t) * 10 for t in times], [f["ms"] for f in self.s["frames"]]
        )
        s = px.import_png(self.root / "sheet.png")
        self.assertEqual(s["size"], [384, 48])
        for i, expected in enumerate(frames):
            self.assertEqual(
                px.rgba(px.flat(s, 0).select(i * 48, 0, 48, 48), s["palette"]), expected
            )
        self.assertEqual(sum(f["ms"] for f in self.s["frames"]), 1800)
        self.assertTrue(
            all(
                f["layers"]["Feet"] == self.s["frames"][0]["layers"]["Feet"]
                for f in self.s["frames"]
            )
        )

    def test_replay(self):
        r = self.root / "R"

        def cli(*args):
            subprocess.run(
                [sys.executable, astra.__file__, args[0], r, *args[1:]],
                check=True,
                capture_output=True,
            )

        cli("init", "test")
        draft = self.root / "draft.json"
        a = wick.buoy()
        px.dump(draft, a)
        cli("save", draft, "--stage", "initial", "--note", "test")
        cli("approve", "--note", "user approved")
        old = (r / "002/sprite.json").read_bytes()
        a["frames"][0]["layers"]["Beacon"][0] = "1" + "." * 23
        px.dump(draft, a)
        cli("save", draft, "--stage", "revision", "--note", "test")
        cli("compare", "002", "--out", self.root / "diff.png")
        d = px.import_png(self.root / "diff.png")
        self.assertEqual(px.rgba(px.flat(d, 0), d["palette"])[3::4].count(255), 36)
        cli("restore", "002", "--note", "back")
        cli("history")
        cli("export", "--out", self.root / "new")
        self.assertEqual((r / "002/sprite.json").read_bytes(), old)
        self.assertEqual((r / "004/sprite.json").read_bytes(), old)
        self.assertEqual(
            (r / "001/export/frame-00.png").read_bytes(),
            (self.root / "new/frame-00.png").read_bytes(),
        )
        self.assertEqual(astra.read(r / "004/record.json")["parent"], "002")
        with self.assertRaises(subprocess.CalledProcessError):
            cli("render", "--out", r / "002/sprite.json")

    def test_diagnostics(self):
        g = px.Grid(8, 8).at(4, 4, "1").rect(1, 0, 4, 1, "1").rect(1, 1, 4, 1, "2")
        s = px.sprite(
            8, 8, "050505 070707", [px.frame(Ink=g), px.frame(Ink=g.at(3, 7, "1"))]
        )
        before = json.dumps(s)
        findings = astra.review(s, self.root)
        self.assertIn([4, 4], findings[0]["isolated"])
        self.assertIn([1, 1, 4], findings[0]["parallelRuns"])
        self.assertTrue(findings[0]["lowContrast"])
        self.assertTrue(findings[1]["anchorSpanChanged"])
        self.assertEqual(json.dumps(s), before)
        s["palette"].pop()
        with self.assertRaises(ValueError):
            px.validate(s)

    def test_contour(self):
        g = px.Grid(8, 8).rect(1, 2, 6, 5, "1").at(3, 1, "1").at(4, 4, ".")
        gaps, bumps = astra.contour_warnings(g)
        self.assertEqual(gaps, [[4, 4]])
        self.assertIn((3, 1), bumps)

    def test_bad_input(self):
        s = wick.buoy()
        s["frames"][0]["ms"] = 17
        with self.assertRaises(ValueError):
            px.validate(s)
        path = self.root / "edge.png"
        subprocess.run(
            ["magick", "-size", "3x3", "xc:#ff000080", "PNG32:" + str(path)], check=True
        )
        with self.assertRaisesRegex(ValueError, "Partial"):
            px.import_png(path)

    def test_importer(self):
        px.export(self.s, self.root)
        archive = self.root / "ref.zip"
        with zipfile.ZipFile(archive, "w") as z:
            z.write(self.root / "idle-1x.gif", "nested/motion.gif")
        cache = self.root / "cache"
        tutorials.sync(cache, archive)
        self.assertEqual(len(tutorials.sync(cache, cache)), 81)
        self.assertEqual(len(list((cache / "frames/motion.gif").glob("*.png"))), 8)
        folder = self.root / "local"
        folder.mkdir()
        (folder / "icon.png").write_bytes((self.root / "frame-00.png").read_bytes())
        tutorials.sync(cache, folder)
        self.assertTrue((cache / "frames/icon.png/0000.png").exists())


if __name__ == "__main__":
    unittest.main()
