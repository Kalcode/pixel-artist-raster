"""Cache Saint11 tutorials locally from the index, folder or ZIP."""
import argparse
import json
import re
import subprocess
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path
from urllib.parse import urljoin

INDEX = "https://saint11.art/blog/pixel-art-tutorials/"
LIST = Path(__file__).resolve().parents[1] / "references/saint11.txt"


def fetch(url):
    with urllib.request.urlopen(url, timeout=15) as response:
        return response.read(32 * 1024 * 1024)


def import_local(source, cache):
    def copy(name, data):
        name = Path(name).name
        if re.fullmatch(r"[\w .()-]+\.(gif|png)", name, re.I) and not name.startswith(
            "."
        ):
            dest = cache / name
            if not dest.exists():
                dest.write_bytes(data())

    if source.is_dir():
        for path in source.rglob("*"):
            if (
                path.is_file()
                and not path.is_symlink()
                and not path.resolve().is_relative_to(cache.resolve())
            ):
                copy(path.name, path.read_bytes)
    else:
        with zipfile.ZipFile(source) as z:
            for item in z.infolist():
                if item.file_size <= 32 * 1024 * 1024:
                    copy(item.filename, lambda: z.read(item))


def sync(cache, source=None, online=False):
    cache.mkdir(exist_ok=True, parents=True)
    urls = {Path(u).name: u for u in LIST.read_text().splitlines()}
    if source:
        import_local(source, cache)
    if online:
        try:
            html = fetch(INDEX).decode()
            for link in re.findall(r"""['"]([^'"]+\.(?:gif|png))['"]""", html, re.I):
                url = urljoin(INDEX, link)
                if url.startswith("https://saint11.art/img/pixel-tutorials/"):
                    urls[Path(url).name] = url
        except OSError as e:
            print("Index unavailable, using saved URLs", e)
    for f in cache.iterdir():
        if f.suffix.lower() in (".gif", ".png"):
            urls.setdefault(f.name, None)
    results = []
    for name, url in urls.items():
        path = cache / name
        dest = cache / "frames" / name
        if online and url and not path.exists():
            try:
                buf = fetch(url)
                if buf.startswith((b"GIF8", b"\x89PNG")):
                    path.write_bytes(buf)
                time.sleep(0.5)
            except OSError as e:
                print(name, e)
                if "urlopen error" in str(e):
                    online = False
        if path.exists() and not dest.exists():
            dest.parent.mkdir(exist_ok=True)
            with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                result = subprocess.run(
                    ["magick", str(path), "-coalesce", tmp + "/%04d.png"]
                )
                if result.returncode == 0:
                    Path(tmp).rename(dest)
        results.append(
            dict(
                subject=re.sub(r"(?<=[a-z])(?=[A-Z])", " ", path.stem),
                file=name,
                url=url,
                artist="Saint11" if url else "local import",
                frames=len(list(dest.glob("*.png"))),
            )
        )
    (cache / "index.json").write_text(json.dumps(results, indent=2))
    print(sum(bool(r["frames"]) for r in results), "of", len(results), "decoded")
    return results


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--cache", type=Path, default=Path(".reference-cache"))
    p.add_argument("--source", type=Path)
    p.add_argument("--online", action="store_true")
    a = p.parse_args()
    sync(a.cache, a.source, a.online)
