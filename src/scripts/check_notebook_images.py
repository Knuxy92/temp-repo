"""เช็คว่าโน้ตบุ๊กวาดรูปติดจริง หลัง export หรือ execute แล้ว

ดูทุกเซลล์ที่เรียกวาดกราฟ แล้วตรวจว่ามี output รูป (image/png) หรือไม่
และมีรูปที่ว่างเกินไป (ไฟล์เล็กผิดปกติ หรือ resolution เล็ก) หรือไม่
ผ่านหมดพิมพ์ ALL IMAGES OK ไม่งั้น exit 1 พร้อมรายการเซลล์ที่พลาด
"""

from __future__ import annotations

import base64
import re
import sys
import warnings
from pathlib import Path

import nbformat

warnings.filterwarnings("ignore", category=nbformat.validator.MissingIDFieldWarning)

NOTEBOOK_DIR = Path(__file__).resolve().parents[1] / "notebook"
NOTEBOOKS = [
    "1_data_prep.ipynb",
    "2_eda.ipynb",
    "3_communication.ipynb",
    "4_eda_insight.ipynb",
]

# เซลล์ที่มีคำสั่งวาดกราฟอย่างใดอย่างหนึ่ง คาดว่าต้องมีรูปออกมา
DRAW_CALL = re.compile(
    r"\b(plt\.|ax\w*\.|\.plot\(|\.bar\(|\.barh\(|\.hist\(|\.scatter\(|"
    r"\.boxplot\(|\.imshow\(|\.pie\(|\.show\()",
)

# เซลล์ที่เรียกฟังก์ชันวาดกราฟรวมจาก toolkit.charts ก็วาดรูปออกมาเช่นกัน
CHART_FACTORY = "toolkit.charts"

MIN_BYTES = 2000
MIN_SIDE = 64


def png_size(data_b64: str) -> tuple[int, int, int]:
    raw = base64.b64decode(data_b64)
    width = int.from_bytes(raw[16:20], "big") if raw[16:20] else 0
    height = int.from_bytes(raw[20:24], "big") if raw[20:24] else 0
    return len(raw), width, height


def check_notebook(path: Path) -> tuple[list[str], list[str], int]:
    nb = nbformat.read(path, as_version=4)
    missing: list[str] = []
    blank: list[str] = []
    figures = 0

    for index, cell in enumerate(nb.cells):
        if cell.cell_type != "code":
            continue
        source = cell.source or ""
        if not DRAW_CALL.search(source) and CHART_FACTORY not in source:
            continue
        figures += 1
        images = [
            output
            for output in cell.get("outputs", [])
            if output.get("output_type") == "display_data"
            and "image/png" in output.get("data", {})
        ]
        if not images:
            missing.append(f"cell {index}")
            continue
        for image in images:
            size, width, height = png_size(image["data"]["image/png"])
            if size < MIN_BYTES or width < MIN_SIDE or height < MIN_SIDE:
                blank.append(f"cell {index} ({size}B {width}x{height})")

    return missing, blank, figures


def main() -> None:
    total_missing = 0
    total_blank = 0

    for name in NOTEBOOKS:
        path = NOTEBOOK_DIR / name
        if not path.exists():
            print(f"MISS FILE {name}")
            total_missing += 1
            continue
        missing, blank, figures = check_notebook(path)
        total_missing += len(missing)
        total_blank += len(blank)
        status = "ok" if not missing and not blank else "FAIL"
        print(f"[{status}] {name}  figures={figures} missing={len(missing)} blank={len(blank)}")
        for item in missing:
            print(f"    no image -> {item}")
        for item in blank:
            print(f"    blank?   -> {item}")

    print()
    if total_missing or total_blank:
        print(f"IMAGES FAIL missing={total_missing} blank={total_blank}")
        sys.exit(1)
    print("ALL IMAGES OK")


if __name__ == "__main__":
    main()