"""ตรวจและรายงานแถวซ้ำ"""

from __future__ import annotations

import pandas as pd


def duplicate_mask(df: pd.DataFrame, keys: list[str] | None = None) -> pd.Series:
    """True ทุกแถวที่ซ้ำกันตามคอลัมน์ keys ถ้าไม่ใส่ใช้ทุกคอลัมน์

    ใช้ keep=False คือทั้งกลุ่มซ้ำถูก mark หมด ไม่ใช่แค่ตัวที่สองไปเป็นต้น
    """
    subset = keys if keys is not None else list(df.columns)
    return df.duplicated(subset=subset, keep=False)


def dup_report(df: pd.DataFrame, keys: list[str] | None = None) -> pd.DataFrame:
    """สรุปจำนวนแถวซ้ำและจำนวนกลุ่มซ้ำ เป็นตารางแถวเดียว"""
    subset = keys if keys is not None else list(df.columns)
    mask = df.duplicated(subset=subset, keep=False)
    groups = df[mask].groupby(subset, dropna=False).size()
    return pd.DataFrame(
        {
            "dup_rows": [int(mask.sum())],
            "dup_groups": [len(groups)],
            "rows": [len(df)],
        }
    )
