"""Build a portable studio archive and verify that all files decompress."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
from build import ROOT, page


def package():
    (ROOT / "index.html").write_text(page())
    folder = ROOT / "dist"
    folder.mkdir(exist_ok=True)
    path = folder / "raster-studio.zip"
    with ZipFile(path, "w", ZIP_DEFLATED) as archive:
        for name in (
            "index.html",
            "LICENSE",
            "Raster Studio.command",
            "Install Raster MCP.command",
            "Raster with Claude.command",
            "Raster with Codex.command",
            "CLAUDE.md",
            "studio",
            "skills/astra",
            "demo",
            "showcase",
            "tests",
            "AGENTS.md",
        ):
            item = ROOT / name
            files = sorted(item.rglob("*")) if item.is_dir() else [item]
            for f in files:
                if (
                    f.is_file()
                    and not f.name.startswith(".")
                    and "__pycache__" not in f.parts
                ):
                    archive.write(f, Path("Raster Studio") / f.relative_to(ROOT))
        start = (
            (ROOT / "studio/README.md")
            .read_text()
            .replace("](MCP.md)", "](studio/MCP.md)")
            .replace("](../showcase/", "](showcase/")
        )
        archive.writestr("Raster Studio/README.md", start)
    with ZipFile(path) as archive:
        assert archive.testzip() is None
    print(path)


if __name__ == "__main__":
    package()
