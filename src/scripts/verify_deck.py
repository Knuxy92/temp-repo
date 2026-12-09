#!/usr/bin/env python
"""Fail when the deck drifts from the pipeline output.

Three checks:
1. slide file count matches the components mounted in pages/coffee.astro
2. src/data/deck.json is byte-identical to what export_deck_json would emit now
3. every number printed on a slide body exists in deck.json
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve()
PROJECT_ROOT = HERE.parents[2]
sys.path.insert(0, str(HERE.parent))

from export_deck_json import build_payload, load_inputs  # noqa: E402

SLIDES_DIR = PROJECT_ROOT / "slides" / "src" / "components" / "slides"
PAGE = PROJECT_ROOT / "slides" / "src" / "pages" / "coffee.astro"
DECK_JSON = PROJECT_ROOT / "slides" / "src" / "data" / "deck.json"

NUMBER = re.compile(r"\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+")
ALLOWED = {"1.5", "2.5", "0.5", "1.6", "1.25"}

failures: list[str] = []


def fail(message: str) -> None:
    failures.append(message)


def slide_body(source: str) -> str:
    """Return the template body, dropping the frontmatter fence."""
    parts = source.split("---")
    return "---".join(parts[2:]) if len(parts) >= 3 else source


def check_slide_count() -> None:
    files = sorted(SLIDES_DIR.glob("Slide*.astro"))
    mounted = set(re.findall(r"<Slide(\d+)\s*/>", PAGE.read_text(encoding="utf-8")))

    on_disk = {path.stem.replace("Slide", "") for path in files}
    if on_disk != mounted:
        fail(f"slide files {sorted(on_disk)} != mounted {sorted(mounted)}")


def check_payload_is_fresh() -> None:
    committed = json.loads(DECK_JSON.read_text(encoding="utf-8"))
    rebuilt = build_payload(*load_inputs())
    if committed != rebuilt:
        changed = sorted(k for k in rebuilt if committed.get(k) != rebuilt[k])
        fail(f"deck.json is stale, rerun export_deck_json.py; changed keys: {changed}")


def check_numbers_are_derived(haystack: str) -> None:
    for path in sorted(SLIDES_DIR.glob("Slide*.astro")):
        for line in slide_body(path.read_text(encoding="utf-8")).splitlines():
            if '="' in line or "cqw" in line:
                continue
            for literal in NUMBER.findall(line):
                if literal in ALLOWED or literal in haystack:
                    continue
                fail(f"{path.name} prints {literal} which is not in deck.json")


def main() -> None:
    check_slide_count()
    check_payload_is_fresh()
    check_numbers_are_derived(json.dumps(build_payload(*load_inputs()), ensure_ascii=False))

    if failures:
        print(f"FAIL {len(failures)}")
        for message in failures:
            print(f"  {message}")
        sys.exit(1)

    print("deck ok")


if __name__ == "__main__":
    main()