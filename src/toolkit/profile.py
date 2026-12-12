"""สำรวจ DataFrame หนึ่งครั้งได้ทุกอย่างที่ใช้ตัดสินใจตอนเริ่ม clean"""

from __future__ import annotations

import pandas as pd


def profile(df: pd.DataFrame) -> pd.DataFrame:
    """สร้างตารางสรุปหนึ่งแถวต่อหนึ่งคอลัมน์

    คืนคอลัมน์ dtype, rows, non_null, missing_pct, nunique, min, max,
    top, top_freq โดย min/max มีเฉพาะคอลัมน์ตัวเลข top/top_freq มีเฉพาะ
    คอลัมน์ object หรือ category
    """
    rows: list[dict] = []
    for name, series in df.items():
        non_null = int(series.notna().sum())
        entry: dict = {
            "name": name,
            "dtype": str(series.dtype),
            "rows": len(series),
            "non_null": non_null,
            "missing_pct": round((len(series) - non_null) / len(series) * 100, 2) if len(series) else 0.0,
            "nunique": int(series.nunique(dropna=True)),
        }
        if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series):
            entry["min"] = series.min()
            entry["max"] = series.max()
        is_category = (
            not pd.api.types.is_numeric_dtype(series)
            and not pd.api.types.is_bool_dtype(series)
            and not pd.api.types.is_datetime64_any_dtype(series)
        )
        if is_category:
            mode = series.mode(dropna=True)
            if not mode.empty:
                entry["top"] = mode.iloc[0]
                entry["top_freq"] = int((series == mode.iloc[0]).sum())
        rows.append(entry)
    return pd.DataFrame(rows)
