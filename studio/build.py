"""Produce the standalone studio using local demo artwork and studio source."""
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def read(path):
    return json.loads(path.read_text())


def project(slug, name):
    d = ROOT / "showcase" / slug
    items = []
    for i, file in enumerate(sorted(d.glob("[0-9]*/record.json"))):
        record = read(file)
        stage = {
            "concept": 1,
            "low-fi": 2,
            "hi-fi": 3,
            "cleanup": 3,
            "idle": 3,
            "final": 4,
        }[record["stage"]]
        if slug == "moon" and i == 5:
            stage = 4
        parent = int(record["parent"]) - 1 if record.get("parent") else None
        items.append(
            dict(
                stage=stage,
                title=record["stage"].capitalize(),
                note=record["note"],
                parent=parent,
                group=0 if stage == 1 else i,
                art=read(file.parent / "sprite.json"),
                manual=True,
            )
        )
    return dict(
        name=name,
        brief=(d / "brief.md").read_text().strip(),
        versions=items,
        head=int((d / "HEAD").read_text()) - 1,
        n=items[-1]["art"]["size"][0],
    )


def page(token=None):
    projects = [
        project("wick", "Wick"),
        read(ROOT / "showcase/pip-project.json")["project"],
        project("buoy", "Signal buoy"),
        project("moon", "Moon potion"),
    ]
    wick = projects[0]
    wick["clips"] = [dict(name="Idle", id=wick["head"])]
    for demo in read(ROOT / "showcase/wick-clips.json"):
        n = len(wick["versions"])
        wick["clips"].append(dict(name=demo["name"], id=n))
        wick["versions"].append(
            dict(
                title=demo["name"],
                note=demo["note"],
                parent=wick["head"],
                group=n,
                stage=4,
                manual=True,
                art=demo["art"],
            )
        )
    data = json.dumps(
        dict(projects=projects, token=token), separators=(",", ":")
    ).replace("<", r"\u003c")
    code = "\n".join(
        (HERE / name).read_text()
        for name in (
            "art.js",
            "formats.js",
            "artist.js",
            "motion.js",
            "clips.js",
            "layers.js",
            "commands.js",
            "app.js",
            "link.js",
        )
    )
    return (
        (HERE / "page.html")
        .read_text()
        .replace("/*STYLE*/", (HERE / "style.css").read_text())
        .replace("/*CODE*/", code)
        .replace("%%DATA%%", data)
    )


if __name__ == "__main__":
    (ROOT / "index.html").write_text(page())
