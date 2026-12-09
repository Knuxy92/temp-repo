import json
import uuid
from pathlib import Path

NOTEBOOK_DIR = Path(__file__).resolve().parents[1] / "notebook"

NOTEBOOKS = {
    "1": "1_data_prep.ipynb",
    "2": "2_eda.ipynb",
    "3": "3_communication.ipynb",
}

TITLES = {
    "1": "การเตรียมและจัดการข้อมูล",
    "2": "การสำรวจข้อมูล",
    "3": "การสื่อสารข้อมูล",
}


def markdown(text: str) -> dict:
    return {
        "cell_type": "markdown",
        "id": uuid.uuid4().hex[:8],
        "metadata": {},
        "source": text.splitlines(keepends=True),
    }


def code(text: str) -> dict:
    return {
        "cell_type": "code",
        "execution_count": None,
        "id": uuid.uuid4().hex[:8],
        "metadata": {},
        "outputs": [],
        "source": text.splitlines(keepends=True),
    }


def build_notebook(cells: list[dict]) -> dict:
    return {
        "cells": cells,
        "metadata": {
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python", "version": "3.14"},
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }


def write_notebook(stem: str, cells: list[dict]) -> Path:
    NOTEBOOK_DIR.mkdir(parents=True, exist_ok=True)

    target = NOTEBOOK_DIR / NOTEBOOKS[stem]
    target.write_text(json.dumps(build_notebook(cells), indent=1, ensure_ascii=False), encoding="utf-8")

    return target