"""Cleaning pipeline package.

All logic lives in `pipeline.py`. Import from there directly:

    from pipeline import load_raw, recover_outliers

Names are re-exported lazily (PEP 562) so the imports above resolve to the
`pipeline.py` module without importing it eagerly, which keeps
`python -m pipeline` from executing the module twice.
"""

import importlib
from typing import Any


def __getattr__(name: str) -> Any:
    module = importlib.import_module(".pipeline", __name__)
    return getattr(module, name)


def __dir__() -> list[str]:
    module = importlib.import_module(".pipeline", __name__)
    return sorted(set(globals()) | set(dir(module)))