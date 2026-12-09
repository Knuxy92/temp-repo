"""ตรวจรูปแบบ URL"""

from __future__ import annotations

import re

import pandas as pd

# http หรือ https เท่านั้น โดเมนต้องมีจุดอย่างน้อยหนึ่งจุด path กับ query อะไรก็ได้
_URL = re.compile(
    r"^https?://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*(:\d+)?(/[^\s]*)?$"
)


def url_mask(series: pd.Series) -> pd.Series:
    """True คือ URL ที่ขึ้นต้น http หรือ https และมีโดเมนถูกรูป"""
    return series.astype("string").str.strip().str.match(_URL, na=False)
