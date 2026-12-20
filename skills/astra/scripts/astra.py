"""Revision store, renderer and review tools for Raster."""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from pixel import Grid, dump, export, flat, png, validate


def read(path):
    return json.loads(Path(path).read_text())


def contour_warnings(g):
    """Flag short reversals in the outer contour and enclosed one-pixel gaps."""
    gaps = []
    for y in range(1, g.h - 1):
        for x in range(1, g.w - 1):
            if g.get(x, y) == "." and all(
                g.get(x + dx, y + dy) != "."
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))
            ):
                gaps.append([x, y])
    bumps = set()
    for vertical in (False, True):
        width, height = (g.h, g.w) if vertical else (g.w, g.h)

        def point(i, j):
            return (j, i) if vertical else (i, j)

        edges = []
        for i in range(width):
            solid = [j for j in range(height) if g.get(*point(i, j)) != "."]
            edges.append((solid[0], solid[-1]) if solid else None)
        for i in range(1, width - 1):
            a, b, c = edges[i - 1 : i + 2]
            if a and b and c:
                for j in (0, 1):
                    if a[j] == c[j] and abs(b[j] - a[j]) == 1:
                        bumps.add(point(i, b[j]))
    return gaps, sorted(bumps)


def review(s, out):
    validate(s)
    out = Path(out)
    out.mkdir(exist_ok=True, parents=True)
    pal = s["palette"]
    w, h = s["size"]
    count = len(s["frames"])
    board = Grid(w * 5, h * count)
    colors = pal + ["fff2d9", "152033", "f61577", "62d6ff"]
    # Use an extended temporary palette for proof colors.
    from pixel import KEYS

    if len(colors) >= len(KEYS):
        raise ValueError("Review needs four spare colors")
    light, dark, pink, blue = KEYS[len(pal) + 1 : len(colors) + 1]
    findings = []
    _, ay = s["anchor"]
    for i in range(count):
        g = flat(s, i)
        prev = flat(s, i - 1)
        marks = Grid(w, h, g.data())
        onion = Grid(w, h)
        sil = Grid(w, h)
        islands = []
        weak = []
        changes = 0

        def lum(c):
            r, green, b = bytes.fromhex(pal[KEYS.index(c) - 1])
            return (299 * r + 587 * green + 114 * b) / 1000

        for y in range(h):
            for x in range(w):
                c = g.get(x, y)
                p = prev.get(x, y)
                if c != p:
                    changes += 1
                onion.at(
                    x,
                    y,
                    c
                    if c == p
                    else (blue if p == "." else pink if c == "." else light),
                )
                if c == ".":
                    continue
                sil.at(x, y, dark)
                near = [
                    g.get(x + dx, y + dy)
                    for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0))
                ]
                if c not in near:
                    islands.append([x, y])
                    marks.at(x, y, pink)
                elif any(k not in (".", c) and abs(lum(k) - lum(c)) < 12 for k in near):
                    weak.append([x, y])
                    marks.at(x, y, blue)
        # Adjacent matching runs are potential parallel bands.
        bands = []
        for y in range(1, h):
            for x in range(w - 2):
                above = g.get(x, y - 1)
                c = g.get(x, y)
                if "." in (above, c) or above == c:
                    continue
                if g.get(x - 1, y) == c or g.get(x - 1, y - 1) == above:
                    continue
                end = x
                while g.get(end, y) == c and g.get(end, y - 1) == above:
                    end += 1
                if end - x >= 3 and g.get(end, y) != c and g.get(end, y - 1) != above:
                    bands.append([x, y, end - x])
        feet = [x for x in range(w) if g.get(x, ay) != "."]
        gaps, bumps = contour_warnings(g)
        findings.append(
            dict(
                frame=i,
                pinholes=gaps,
                contourBumps=bumps,
                parallelRuns=bands,
                isolated=islands,
                lowContrast=weak,
                changed=changes,
                anchorRowSpan=[min(feet), max(feet)] if feet else None,
            )
        )
        for j, art in enumerate((g, g, sil, marks, onion)):
            board.rect(j * w, i * h, w, h, light if j in (0, 2) else dark).stamp(
                j * w, i * h, art
            )
    for f in findings:
        f["anchorSpanChanged"] = f["anchorRowSpan"] != findings[0]["anchorRowSpan"]
    dump(out / "review.json", findings)
    png(out / "proof.png", board, colors, 4)
    return findings


def compare(a, b, path):
    from pixel import rgba

    w, h = b["size"]
    if a["size"] != b["size"]:
        raise ValueError("Compare revisions of equal dimensions")
    n = max(len(t["frames"]) for t in (a, b))
    g = Grid(w, h * n)
    for i in range(n):

        def pixels(s):
            return rgba(flat(s, i % len(s["frames"])), s["palette"])

        x, y = pixels(a), pixels(b)
        for k in range(w * h):
            p = k * 4
            if x[p : p + 4] != y[p : p + 4]:
                g.at(k % w, k // w + i * h, "1" if y[p + 3] else "2")
    png(path, g, ["35b6ad", "ee4773"], 6)


def revision(root, ref=None):
    name = ref or (root / "HEAD").read_text().strip()
    if not name.isdecimal() or not (root / name / "record.json").exists():
        raise ValueError(f"Unknown revision {name}")
    return root / name


def save(root, s, stage, note, parent=None, approved=False):
    validate(s)
    if not (root / "brief.md").is_file():
        raise ValueError("Initialize the project first")
    if (root / "HEAD").exists() or parent:
        parent = revision(root, parent).name
    ids = (int(d.name) for d in root.iterdir() if d.name.isdecimal())
    name = f"{max(ids,default=0)+1:03}"
    target = root / name
    with TemporaryDirectory(dir=root) as tmp:
        d = Path(tmp)
        dump(d / "sprite.json", s)
        review(s, d)
        export(s, d / "export")
        dump(
            d / "record.json",
            dict(stage=stage, note=note, parent=parent, approved=approved),
        )
        d.rename(target)
    head = root / ".next"
    head.write_text(name + "\n")
    head.replace(root / "HEAD")
    return target


def init(root, brief):
    root.mkdir(exist_ok=True, parents=True)
    with (root / "brief.md").open("x") as f:
        f.write(brief + "\n")


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    for cmd in (
        "init",
        "save",
        "restore",
        "history",
        "render",
        "inspect",
        "compare",
        "export",
        "approve",
    ):
        q = sub.add_parser(cmd)
        q.add_argument("project", type=Path)
        if cmd == "init":
            q.add_argument("brief")
        if cmd == "save":
            q.add_argument("source", type=Path)
            q.add_argument("--stage", required=True)
            q.add_argument("--parent")
        if cmd in ("restore", "approve", "save"):
            q.add_argument("--note", required=True)
        if cmd in ("restore", "compare"):
            q.add_argument("revision")
        if cmd in ("compare", "render", "export", "inspect"):
            q.add_argument("--at")
            q.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    r = a.project
    if a.cmd == "init":
        return init(r, a.brief)
    if a.cmd == "history":
        for d in sorted(r.glob("[0-9]*/record.json")):
            print(d.parent.name, read(d))
        print("current", revision(r).name)
        return
    if a.cmd == "save":
        return print(save(r, read(a.source), a.stage, a.note, a.parent))
    d = revision(r, getattr(a, "at", None))
    s = read(d / "sprite.json")
    if a.cmd in ("restore", "approve"):
        base = d if a.cmd == "approve" else revision(r, a.revision)
        print(
            save(
                r,
                read(base / "sprite.json"),
                read(base / "record.json")["stage"],
                a.note,
                base.name,
                a.cmd == "approve",
            )
        )
        return
    out = a.out.resolve()
    if out.is_relative_to(r.resolve()) and any(
        f.isdecimal() for f in out.relative_to(r.resolve()).parts[:1]
    ):
        p.error("Write outside the revision archive")
    if a.cmd in ("render", "compare") and out.exists() and out.suffix.lower() != ".png":
        p.error("Choose a PNG output file")
    if a.cmd == "export":
        if out.exists() and any(out.iterdir()):
            p.error("Choose an empty export directory")
        export(s, out)
    elif a.cmd == "inspect":
        review(s, out)
    elif a.cmd == "compare":
        compare(read(revision(r, a.revision) / "sprite.json"), s, out)
    else:
        png(out, flat(s, 0), s["palette"], 8)


if __name__ == "__main__":
    main()
