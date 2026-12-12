"""Run scripts/prepare-data.py with an interpreter that has pandas installed.

The build runs through bun, whose shell may not have the project venv on PATH.
This wrapper looks for project/workspace venvs first, then falls back to the
current interpreter, and reports a clear error when pandas is missing.
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENV_DIRS = [
    ROOT / ".venv",
    ROOT / "venv",
    ROOT.parent / ".venv",
    ROOT.parent / "venv",
    ROOT.parent.parent / ".venv",
    ROOT.parent.parent / "venv",
]
SCRIPT = ROOT / "scripts" / "prepare-data.py"
OUT_DIR = ROOT / "public" / "data"
REQUIRED_JSON = ("overview.json", "records.json", "meta.json")

CANDIDATES = [
    *(venv / "bin" / "python" for venv in VENV_DIRS),
    *(venv / "Scripts" / "python.exe" for venv in VENV_DIRS),
    Path(sys.executable),
]


SOURCE_CANDIDATES = (
    ROOT / "data" / "supermarket_sales_clean.csv",
    ROOT.parent / "src" / "output" / "supermarket_sales_clean.csv",
    ROOT.parent / "outputs" / "supermarket_sales_clean.csv",
)


def has_source_csv() -> bool:
    return any(candidate.exists() for candidate in SOURCE_CANDIDATES)


def has_prebuilt_data() -> bool:
    if not OUT_DIR.is_dir():
        return False
    return all(
        (OUT_DIR / name).is_file() and (OUT_DIR / name).stat().st_size > 0
        for name in REQUIRED_JSON
    )


def has_pandas(executable: Path) -> bool:
    try:
        result = subprocess.run(
            [str(executable), "-c", "import pandas"],
            capture_output=True,
            timeout=60,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return False
    return result.returncode == 0


def main() -> int:
    if has_source_csv():
        for candidate in CANDIDATES:
            if not candidate.exists():
                continue
            if has_pandas(candidate):
                return subprocess.call([str(candidate), str(SCRIPT)])

    if has_prebuilt_data():
        print(
            "prepare-data: ข้ามการสร้างใหม่และใช้ไฟล์ข้อมูลที่เตรียมไว้แล้วใน public/data/ "
            "(ไม่พบ source CSV หรือสภาพแวดล้อมไม่มี pandas เช่น Vercel)"
        )
        return 0

    print(
        "prepare-data: ไม่พบ Python ที่มี pandas และไม่มีไฟล์ข้อมูลครบใน public/data/\n"
        f"  ลองแล้ว: {', '.join(str(path) for path in CANDIDATES)}\n"
        "  ติดตั้งด้วย: pip install pandas  หรือสร้าง venv ที่ repo root",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
