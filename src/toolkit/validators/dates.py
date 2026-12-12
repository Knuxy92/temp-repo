"""ตรวจข้อความที่เป็นวันที่ตามรูปที่กำหนด ไม่เดาเอง"""

from __future__ import annotations

import pandas as pd

DEFAULT_DATE_FORMATS = [
    "%Y-%m-%d",
    "%d/%m/%Y",
    "%Y/%m/%d",
    "%d-%m-%Y",
    "%Y-%m-%d %H:%M:%S",
    "%d/%m/%Y %H:%M",
]


def date_string_mask(
    series: pd.Series, formats: list[str] | None = None
) -> pd.Series:
    """True คือข้อความที่อ่านเป็นวันที่ได้ตามรูปใน formats อย่างน้อยหนึ่งรูป

    ใช้ format ตายตัวแทน parser อัตโนมัติ เพราะ pandas เดาเองแล้ว "2023"
    กลายเป็น 1 มกราคม 2023 เฉย ๆ ซึ่งไม่ใช่วันที่ที่คนพิมพ์ตั้งใจ
    """
    use = formats if formats is not None else DEFAULT_DATE_FORMATS
    text = series.astype("string").str.strip()
    result = pd.Series(False, index=series.index)
    for fmt in use:
        parsed = pd.to_datetime(text, errors="coerce", format=fmt)
        result = result | parsed.notna()
    return result & text.notna()
