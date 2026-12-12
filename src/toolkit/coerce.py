"""แปลงชนิดข้อมูลอย่างปลอดภัย รู้เสมอว่าแถวไหนแปลงไม่ได้"""

from __future__ import annotations

import pandas as pd


def to_numeric_safe(series: pd.Series) -> tuple[pd.Series, pd.Series]:
    """แปลงเป็นตัวเลข คืน (ค่า, mask แถวที่แปลงไม่ได้)

    แถวที่แปลงไม่ได้จะเป็น NA ในค่าที่คืน และ True ใน failure mask
    ค่าว่างเดิมไม่นับเป็นความล้มเหลว
    """
    numeric = pd.to_numeric(series, errors="coerce")
    was_null = series.isna()
    failed = numeric.isna() & ~was_null
    return numeric, failed


def to_datetime_safe(
    series: pd.Series, formats: list[str] | None = None
) -> tuple[pd.Series, pd.Series]:
    """แปลงเป็น datetime คืน (ค่า, mask แถวที่แปลงไม่ได้)

    formats ว่างคือใช้ parser ของ pandas แบบเดาอัตโนมัติ ถ้าใส่ formats
    จะลองตามรูปที่ให้เท่านั้น กันเคสอย่าง "2023" ที่เดาเองแล้วกลายเป็น 1 มกรา
    """
    if formats is None:
        parsed = pd.to_datetime(series, errors="coerce", format="mixed")
    else:
        parsed = pd.Series(pd.NaT, index=series.index, dtype="datetime64[ns]")
        for fmt in formats:
            attempt = pd.to_datetime(series, errors="coerce", format=fmt)
            parsed = parsed.fillna(attempt)
    was_null = series.isna()
    failed = parsed.isna() & ~was_null
    return parsed, failed
