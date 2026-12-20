"""Bundle a self-contained local review page for one or more Raster projects."""
import json
import argparse
from pathlib import Path
from pixel import KEYS, validate
from astra import read, revision


def bundle(roots, out):
    if out.suffix.lower() != ".html":
        raise ValueError("Choose an HTML output file")
    projects = []
    for root in roots:
        if (
            out.resolve().is_relative_to(root.resolve())
            and out.resolve().relative_to(root.resolve()).parts[0].isdecimal()
        ):
            raise ValueError("Keep the gallery outside archived revisions")
        head = revision(root).name
        items = []
        for d in sorted(root.iterdir()):
            if not d.name.isdecimal() or not (d / "record.json").exists():
                continue
            s = read(d / "sprite.json")
            validate(s)
            items.append(dict(id=d.name, art=s, **read(d / "record.json")))
        projects.append(
            dict(
                title=root.name,
                head=head,
                items=items,
                brief=(root / "brief.md").read_text(),
            )
        )
    data = json.dumps(
        dict(keys=KEYS, projects=projects), separators=(",", ":")
    ).replace("<", r"\u003c")
    out.write_text(
        Path(__file__).with_name("review.html").read_text().replace("%%DATA%%", data)
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("projects", type=Path, nargs="+")
    p.add_argument("--out", required=True, type=Path)
    args = p.parse_args()
    bundle(args.projects, args.out)
