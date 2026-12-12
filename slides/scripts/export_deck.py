"""Render the built Astro deck to PDF and PPTX.

The deck is one long page with 41 stacked slides, so each slide is captured by
writing a throwaway copy of dist/coffee/index.html that hides every slide except
one and pins that slide to a 1920x1080 frame.

Run from slides/:
    python scripts/export_deck.py
"""

from __future__ import annotations

import functools
import http.server
import importlib.util
import os
import pathlib
import subprocess
import sys
import tempfile
import threading

SLIDE_DIR = pathlib.Path(__file__).resolve().parents[1]
DIST = SLIDE_DIR / "dist"
ENTRY = DIST / "coffee" / "index.html"
OUT = SLIDE_DIR / "out"
SLIDE_COUNT = 41
SCALE = 2
VIEWPORT = (1920, 1080)
PDF_RESOLUTION = 192
OUTPUT_NAME = "Supermarket_Sales_Deck"

ISOLATE = """
main {{ max-width: none; margin: 0; padding: 0; display: block; }}
body {{ background: #fff; }}
.w {{ display: none; }}
.w small {{ display: none; }}
.w:nth-of-type({index}) {{ display: block; }}
.w:nth-of-type({index}) .s {{
  width: {width}px;
  height: {height}px;
  aspect-ratio: auto;
  border-radius: 0;
  box-shadow: none;
}}
"""

CHROME_CANDIDATES = [
    os.environ.get("CHROME_PATH"),
    "google-chrome",
    "chrome",
    "chromium",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
]

def resolve_chrome() -> str:
    for candidate in CHROME_CANDIDATES:
        if not candidate:
            continue
        try:
            probe = subprocess.run([candidate, "--version"], capture_output=True, check=False)
        except OSError:
            continue
        if probe.returncode == 0:
            return candidate
    raise RuntimeError("no chrome binary found: set CHROME_PATH")


def build() -> None:
    subprocess.run(["bun", "run", "build"], cwd=SLIDE_DIR, check=True)


def write_isolated_copy(html: str, index: int, target: pathlib.Path) -> None:
    style = ISOLATE.format(index=index, width=VIEWPORT[0], height=VIEWPORT[1])
    target.write_text(html.replace("</head>", f"<style>{style}</style></head>"), encoding="utf-8")


def screenshot(chrome: str, url: str, target: pathlib.Path) -> None:
    subprocess.run(
        [
            chrome,
            "--headless",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir={target.parent / 'profile'}",
            f"--force-device-scale-factor={SCALE}",
            f"--window-size={VIEWPORT[0]},{VIEWPORT[1]}",
            "--virtual-time-budget=9000",
            f"--screenshot={target}",
            url,
        ],
        check=True,
        capture_output=True,
    )


def build_pdf(images: list, target: pathlib.Path) -> None:
    images[0].save(
        target,
        save_all=True,
        append_images=images[1:],
        resolution=PDF_RESOLUTION,
        quality=95,
    )


def build_pptx(paths: list[pathlib.Path], target: pathlib.Path) -> None:
    from pptx import Presentation
    from pptx.util import Inches

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    for path in paths:
        slide = prs.slides.add_slide(blank)
        slide.shapes.add_picture(
            str(path), 0, 0, width=prs.slide_width, height=prs.slide_height
        )

    prs.save(target)


def capture_all(
    chrome: str, html: str, base: str, page_dir: pathlib.Path, tmpdir: pathlib.Path
) -> list[pathlib.Path]:
    paths = []
    for index in range(1, SLIDE_COUNT + 1):
        page = page_dir / f"__export-{index:02d}.html"
        shot = tmpdir / f"slide-{index:02d}.png"
        write_isolated_copy(html, index, page)
        screenshot(chrome, f"{base}/coffee/{page.name}", shot)
        page.unlink(missing_ok=True)
        paths.append(shot)
        print(f"  captured {index}/{SLIDE_COUNT}")
    return paths


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None:
        pass


def main() -> int:
    from PIL import Image

    if not ENTRY.exists():
        print("dist/coffee/index.html missing: run bun run build first", file=sys.stderr)
        return 1

    build()
    chrome = resolve_chrome()
    html = ENTRY.read_text(encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    has_pptx = importlib.util.find_spec("pptx") is not None

    handler = functools.partial(QuietHandler, directory=str(DIST))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"

    try:
        with tempfile.TemporaryDirectory() as tmp:
            tmpdir = pathlib.Path(tmp)
            paths = capture_all(chrome, html, base, DIST / "coffee", tmpdir)
            images = [Image.open(path).convert("RGB") for path in paths]

            pdf_path = OUT / f"{OUTPUT_NAME}.pdf"
            build_pdf(images, pdf_path)
            print(f"wrote {pdf_path} ({pdf_path.stat().st_size:,} bytes)")

            if has_pptx:
                pptx_path = OUT / f"{OUTPUT_NAME}.pptx"
                build_pptx(paths, pptx_path)
                print(f"wrote {pptx_path} ({pptx_path.stat().st_size:,} bytes)")
            else:
                print("skip  python-pptx not installed (PDF exported)")
    finally:
        server.shutdown()
        for page in (DIST / "coffee").glob("__export-*.html"):
            page.unlink(missing_ok=True)

    return 0


if __name__ == "__main__":
    sys.exit(main())