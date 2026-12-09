import argparse
import re
import sys
from pathlib import Path

import nbformat
from nbconvert import HTMLExporter

PROJECT_ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK_DIR = PROJECT_ROOT / "notebook"
OUTPUT_DIR = PROJECT_ROOT.parent / "Easy_Check" / "public" / "notebook"

NOTEBOOKS = {
    "1": "1_data_prep.ipynb",
    "2": "2_eda.ipynb",
    "3": "3_communication.ipynb",
    "4": "4_eda_insight.ipynb",
}


BACK_ICON = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" '
    'stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>'
)

BACK_LINK = (
    '<div style="padding:12px 0 0 24px;">'
    '<a href="/" style="display:inline-flex;align-items:center;gap:8px;padding:8px 16px;'
    'border:1px solid #d0d7de;border-radius:6px;background:#f6f8fa;color:#000000;'
    'text-decoration:none;font:14px/1.4 system-ui,sans-serif;">'
    f"{BACK_ICON}<span>กลับหน้าหลัก</span></a></div>"
)


def inject_back_link(body: str) -> str:
    match = re.search(r"<body[^>]*>", body)
    if not match:
        raise ValueError("exported html has no <body> tag to inject the back link into")

    return body[: match.end()] + "\n" + BACK_LINK + body[match.end() :]


def export_one(stem: str, filename: str) -> Path:
    source = NOTEBOOK_DIR / filename
    if not source.exists():
        raise FileNotFoundError(f"notebook not found: {source}")

    notebook = nbformat.read(source, as_version=4)
    body, _ = HTMLExporter().from_notebook_node(notebook)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    target = OUTPUT_DIR / f"{stem}.html"
    target.write_text(inject_back_link(body), encoding="utf-8")

    return target


def check_all() -> int:
    missing = [f"{stem}.html" for stem in NOTEBOOKS if not (OUTPUT_DIR / f"{stem}.html").exists()]

    if missing:
        print("missing:", ", ".join(missing))
        return 1

    print(f"all {len(NOTEBOOKS)} html present in {OUTPUT_DIR}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Export notebooks to HTML for Easy_Check")
    parser.add_argument("--check", action="store_true", help="only verify the exported files exist")
    args = parser.parse_args()

    if args.check:
        return check_all()

    for stem, filename in NOTEBOOKS.items():
        print("exported:", export_one(stem, filename))

    return check_all()


if __name__ == "__main__":
    sys.exit(main())