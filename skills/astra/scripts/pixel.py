"""Small indexed raster toolkit. The first palette index is transparent."""
import json
import struct
import subprocess
import zlib
from pathlib import Path

KEYS = ".123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz@#"


class Grid:
    def __init__(self, w, h, rows=None):
        self.w, self.h = w, h
        self.rows = (
            [list(row) for row in rows] if rows else [list("." * w) for _ in range(h)]
        )
        if len(self.rows) != h or any(len(r) != w for r in self.rows):
            raise ValueError("Wrong grid size")

    def data(self):
        return ["".join(r) for r in self.rows]

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.rows[y][x]
        return "."

    def at(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.rows[y][x] = c
        return self

    def rect(self, x, y, w, h, c):
        for i in range(max(0, y), min(y + h, self.h)):
            for j in range(max(0, x), min(x + w, self.w)):
                self.rows[i][j] = c
        return self

    def line(self, x, y, a, b, c):
        n = max(abs(a - x), abs(b - y), 1)
        for i in range(n + 1):
            self.at(round(x + (a - x) * i / n), round(y + (b - y) * i / n), c)
        return self

    def oval(self, x, y, w, h, c):
        for i in range(h):
            for j in range(w):
                if ((2 * j + 1 - w) / w) ** 2 + ((2 * i + 1 - h) / h) ** 2 <= 1:
                    self.at(x + j, y + i, c)
        return self

    def fill(self, x, y, c):
        old = self.get(x, y)
        todo = [(x, y)]
        while old != c and todo:
            x, y = todo.pop()
            if 0 <= x < self.w and 0 <= y < self.h and self.get(x, y) == old:
                self.at(x, y, c)
                todo.extend([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)])
        return self

    def stamp(self, x, y, art, erase=False):
        if isinstance(art, Grid):
            art = art.data()
        if isinstance(art, str):
            art = art.strip("\n").splitlines()
        for i, row in enumerate(art):
            for j, c in enumerate(row):
                if c != "." or erase:
                    self.at(x + j, y + i, c)
        return self

    def select(self, x, y, w, h, flip=False):
        return Grid(
            w,
            h,
            [
                [self.get(x + (w - 1 - j if flip else j), y + i) for j in range(w)]
                for i in range(h)
            ],
        )

    def paint(self, mask, colors):
        for y, row in enumerate(self.rows):
            for x, c in enumerate(row):
                if mask.get(x, y) != ".":
                    self.at(x, y, colors.get(c, c))
        return self


def frame(ms=100, **layers):
    return {"ms": ms, "layers": {k: v.data() for k, v in layers.items()}}


def sprite(w, h, colors, frames, anchor=None):
    s = dict(
        version=1,
        size=[w, h],
        palette=colors.split(),
        frames=frames,
        anchor=anchor or [w // 2, h - 1],
    )
    validate(s)
    return s


def validate(s):
    w, h = s["size"]
    if s["version"] != 1 or not (0 < w <= 1024 and 0 < h <= 1024):
        raise ValueError("Unknown format or invalid size")
    x, y = s["anchor"]
    if not (0 <= x < w and 0 <= y < h):
        raise ValueError("Anchor outside canvas")
    if not s["frames"]:
        raise ValueError("At least one frame is required")
    palette = s["palette"]
    if not 1 <= len(palette) < len(KEYS) - 4 or any(
        len(c) != 6 or len(bytes.fromhex(c)) != 3 for c in palette
    ):
        raise ValueError("Invalid palette")
    layers = list(s["frames"][0]["layers"])
    if not layers or not all(layers):
        raise ValueError("Name the layers")
    for f in s["frames"]:
        if list(f["layers"]) != layers or not 10 <= f["ms"] <= 65530 or f["ms"] % 10:
            raise ValueError("Keep layer order and use 10ms increments")
        for rows in f["layers"].values():
            Grid(w, h, rows)
            if set("".join(rows)) - set(KEYS[: 1 + len(palette)]):
                raise ValueError("Off-palette pixel")


def flat(s, i):
    g = Grid(*s["size"])
    for rows in s["frames"][i]["layers"].values():
        g.stamp(0, 0, rows)
    return g


def rgba(g, palette):
    table = dict(zip(KEYS, [bytes(4)] + [bytes.fromhex(c) + b"\xff" for c in palette]))
    return b"".join(table[c] for r in g.rows for c in r)


def pack(fmt, *args):
    return struct.pack("<" + fmt, *args)


def png(path, g, palette, scale=1):
    def chunk(k, b):
        return struct.pack(">I", len(b)) + k + b + struct.pack(">I", zlib.crc32(k + b))

    header = struct.pack(">IIBBBBB", g.w * scale, g.h * scale, 8, 6, 0, 0, 0)
    buf = rgba(g, palette)
    stride = g.w * 4
    raw = b"".join(
        (b"\0" + b"".join(buf[j : j + 4] * scale for j in range(i, i + stride, 4)))
        * scale
        for i in range(0, len(buf), stride)
    )
    Path(path).write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


def ase(path, s):
    """RGB document with named layers and full-size zlib cels."""

    def chunk(kind, b):
        return pack("IH", len(b) + 6, kind) + b

    def string(t):
        b = t.encode()
        return pack("H", len(b)) + b

    w, h = s["size"]
    frames = []
    for i, f in enumerate(s["frames"]):
        chunks = []
        if i == 0:
            for name in f["layers"]:
                chunks.append(
                    chunk(0x2004, pack("6HB3x", 1, 0, 0, 0, 0, 0, 255) + string(name))
                )
            colors = [bytes.fromhex(c) for c in s["palette"]]
            chunks.append(
                chunk(
                    0x2019,
                    pack("III8x", len(colors), 0, len(colors) - 1)
                    + b"".join(b"\0\0" + c + b"\xff" for c in colors),
                )
            )
        for l, rows in enumerate(f["layers"].values()):
            raw = rgba(Grid(w, h, rows), s["palette"])
            chunks.append(
                chunk(
                    0x2005,
                    pack("HhhBHh5xHH", l, 0, 0, 255, 2, 0, w, h) + zlib.compress(raw),
                )
            )
        body = b"".join(chunks)
        frames.append(
            pack("IHHH2xI", 16 + len(body), 0xF1FA, len(chunks), f["ms"], len(chunks))
            + body
        )
    body = b"".join(frames)
    head = pack(
        "I5HIH12xHBB",
        128 + len(body),
        0xA5E0,
        len(frames),
        w,
        h,
        32,
        1,
        s["frames"][0]["ms"],
        len(s["palette"]),
        1,
        1,
    )
    Path(path).write_bytes(head.ljust(128, b"\0") + body)


def dump(path, obj):
    Path(path).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def export(s, out):
    validate(s)
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    w, h = s["size"]
    pal = s["palette"]
    swatches = ["GIMP Palette", "Name: Raster", "Columns: 8", "#"]
    for k, c in enumerate(pal, 1):
        r, g, b = bytes.fromhex(c)
        swatches.append(f"{r:3} {g:3} {b:3}  {KEYS[k]} #{c}")
    (out / "palette.gpl").write_text("\n".join(swatches) + "\n")
    sheet = Grid(w * len(s["frames"]), h)
    meta = dict(size=[w, h], anchor=s["anchor"], frames=[])
    args = []
    for i, f in enumerate(s["frames"]):
        g = flat(s, i)
        sheet.stamp(i * w, 0, g)
        name = out / f"frame-{i:02}.png"
        png(name, g, pal)
        args.extend(["-delay", str(f["ms"] // 10), str(name)])
        meta["frames"].append(dict(rect=[w * i, 0, w, h], ms=f["ms"]))
    png(out / "sheet.png", sheet, pal)
    png(out / "strip.png", sheet, pal, 4)
    png(out / "preview.png", flat(s, 0), pal, 10)
    dump(out / "sheet.json", meta)
    ase(out / "sprite.aseprite", s)
    if len(s["frames"]) > 1:
        for scale in (1, 8):
            subprocess.run(
                [
                    "magick",
                    "-dispose",
                    "Background",
                    *args,
                    "-loop",
                    "0",
                    "-sample",
                    f"{scale*100}%",
                    str(out / f"idle-{scale}x.gif"),
                ],
                check=True,
            )


def import_png(path):
    """Import an 8-bit PNG without resampling or edge matting."""
    path = Path(path).resolve()
    with path.open("rb") as handle:
        header = handle.read(26)
    if header[:8] != b"\x89PNG\r\n\x1a\n" or len(header) != 26 or header[24] > 8:
        raise ValueError("Expected PNG with at most 8 bits per channel")
    w, h = struct.unpack(">II", header[16:24])
    if not (0 < w <= 1024 and 0 < h <= 1024):
        raise ValueError("Invalid canvas dimensions")
    buf = subprocess.check_output(["magick", str(path), "-depth", "8", "rgba:-"])
    if len(buf) != 4 * w * h:
        raise ValueError("Expected one image")
    colors = {}
    g = Grid(w, h)
    for i in range(w * h):
        px = buf[i * 4 : i * 4 + 4]
        if px[3] == 0:
            continue
        if px[3] != 255:
            raise ValueError("Partial transparency, choose an edge treatment first")
        key = colors.setdefault(px[:3].hex(), len(colors) + 1)
        if key >= len(KEYS) - 4:
            raise ValueError("Reduce palette to 59 colors")
        g.at(i % w, i // w, KEYS[key])
    return sprite(w, h, " ".join(colors) or "000000", [frame(Imported=g)])
