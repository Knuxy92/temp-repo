#!/usr/bin/env python
"""ตรวจว่าไม่มีเศษของชุดข้อมูลเก่าตกค้างในไฟล์ที่ผู้ใช้เห็น

ใช้เมื่อเปลี่ยนชุดข้อมูลในเทมเพลตนี้ ชุดอ้างอิงปัจจุบันคือ supermarket_sales
ถ้าเจอคำของชุดเก่า เช่น diamonds, carat, clarity หรือค่าหมวดเพชร แปลว่ายังมีไฟล์ที่ไม่ได้แก้
คำสั่ง: uv run python src/scripts/check_dataset_leftovers.py
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]

SCAN_DIRS = [
    "src/pipeline",
    "src/scripts",
    "src/notebook",
    "src/toolkit",
    "dashboard/src",
    "dashboard/scripts",
    "dashboard/api",
    "slides/src",
    "slides/scripts",
    "Easy_Check/src",
    "docs",
]

SCAN_SUFFIXES = {".py", ".ts", ".tsx", ".astro", ".mjs", ".css", ".ipynb", ".md", ".json"}

SKIP_PARTS = {
    "node_modules",
    "dist",
    ".venv",
    "__pycache__",
    "public/data",
    "data/records",
    "out",
}

STALE_PATTERNS = {
    "ชื่อไฟล์ชุดเก่า": re.compile(r"diamonds?_clean|diamonds?\b", re.IGNORECASE),
    "คอลัมน์ชุดเก่า": re.compile(r"\b(carat|clarity)\b"),
    "ค่าหมวดชุดเก่า": re.compile(r"\b(Ideal|Premium|Very Good|VS1|VS2|VVS1|VVS2|SI1|SI2)\b"),
    "คำภาษาไทยชุดเก่า": re.compile(r"เพชร|กะรัต|ความสะอาดระดับ|ทรงตัด"),
    "เส้นทางเก่า": re.compile(r"\.\./Cleaning/"),
}

ALLOWED_LINES = (
    "STALE_PATTERNS",
    "check_dataset_leftovers",
    "SWAP_DATASET",
    "ชุดเก่า",
    "diamonds_clean.csv",
    "carat recorded",
    "EQUATION_COLUMNS",
)


def is_skipped(path: Path) -> bool:
    if path.name in {Path(__file__).name, "SWAP_DATASET.md"}:
        return True
    text = path.as_posix()
    return any(part in text for part in SKIP_PARTS)


def iter_files() -> list[Path]:
    files: list[Path] = []
    for folder in SCAN_DIRS:
        root = PROJECT_ROOT / folder
        if not root.exists():
            continue
        for path in root.rglob("*"):
            if path.is_dir() or path.suffix.lower() not in SCAN_SUFFIXES:
                continue
            if is_skipped(path):
                continue
            files.append(path)
    return sorted(files)


def scan(path: Path) -> list[tuple[int, str, str]]:
    findings: list[tuple[int, str, str]] = []
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return findings

    for number, line in enumerate(text.splitlines(), start=1):
        if any(token in line for token in ALLOWED_LINES):
            continue
        for label, pattern in STALE_PATTERNS.items():
            match = pattern.search(line)
            if match:
                findings.append((number, label, match.group(0)))
    return findings


def main() -> int:
    total = 0
    for path in iter_files():
        findings = scan(path)
        if not findings:
            continue
        total += len(findings)
        relative = path.relative_to(PROJECT_ROOT)
        for number, label, token in findings[:6]:
            print(f"{relative}:{number}  {label}  {token}")
        if len(findings) > 6:
            print(f"{relative}  และอีก {len(findings) - 6} จุด")

    if total:
        print(f"\nLEFTOVERS {total}")
        return 1

    print("LEFTOVERS none")
    return 0


if __name__ == "__main__":
    sys.exit(main())
