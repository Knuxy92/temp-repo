"""สร้างร่าง data dictionary จากข้อมูลจริง"""

from __future__ import annotations

import pandas as pd


def build_dictionary(
    df: pd.DataFrame, notes: dict[str, str] | None = None
) -> pd.DataFrame:
    """ตารางพจนานุกรมหนึ่งแถวต่อหนึ่งคอลัมน์

    notes คือ dict ชื่อคอลัมน์ -> คำอธิบาย ใส่เพิ่มได้ ไม่ใส่ก็ได้
    inferred_type แยก numeric, boolean, datetime, categorical (object ที่
    unique น้อยกว่า 20 หรือไม่เกิน 5% ของแถว) และ text
    """
    n = len(df)
    rows: list[dict] = []
    for column, series in df.items():
        non_null = int(series.notna().sum())
        nunique = int(series.nunique(dropna=True))
        if pd.api.types.is_bool_dtype(series):
            kind = "boolean"
        elif pd.api.types.is_datetime64_any_dtype(series):
            kind = "datetime"
        elif pd.api.types.is_numeric_dtype(series):
            kind = "numeric"
        elif n > 0 and (nunique <= 20 or nunique <= 0.05 * n):
            kind = "categorical"
        else:
            kind = "text"
        sample = series.dropna()
        rows.append(
            {
                "name": column,
                "meaning": (notes or {}).get(column, ""),
                "inferred_type": kind,
                "dtype": str(series.dtype),
                "non_null": non_null,
                "missing_pct": round((n - non_null) / n * 100, 2) if n else 0.0,
                "unique": nunique,
                "example": sample.iloc[0] if not sample.empty else None,
            }
        )
    return pd.DataFrame(rows)
