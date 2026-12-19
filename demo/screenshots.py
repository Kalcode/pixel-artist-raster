"""Refresh the editor gallery from the standalone build in an isolated browser."""

from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VIEWS = {
    "concepts": 'state.index=1; visit(4); changeTab("direction")',
    "layers": 'visit(8,"Scuttle"); seek(3); changeTab("layers"); selectLayer("Arm"); moveLayer(1)',
    "clips": 'visit(8,"Scuttle"); seek(3); changeTab("clips")',
    "timing": 'state.index=1; visit(8); motionStart("float",2,8); nextMotion(); nextMotion(); seek(3)',
    "history": 'state.index=3; visit(5); changeTab("history")',
}


def capture():
    output = ROOT / "showcase/studio"
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output) as scratch, sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            for name, setup in VIEWS.items():
                page = browser.new_page(
                    viewport={"width": 1320, "height": 900}, reduced_motion="reduce"
                )
                page.goto((ROOT / "index.html").as_uri())
                page.evaluate("() => {" + setup + "; stop(); }")
                page.locator("#notice").evaluate("el => el.hidden = true")
                page.evaluate("document.fonts.ready")
                page.mouse.move(0, 0)
                page.screenshot(path=Path(scratch) / f"{name}.png", animations="disabled")
                page.close()
        finally:
            browser.close()
        for name in VIEWS:
            (Path(scratch) / f"{name}.png").replace(output / f"{name}.png")


if __name__ == "__main__":
    capture()
