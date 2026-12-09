"""รายงานและจัดการค่าว่าง โดยไม่ลบแถวเงียบ ๆ"""

from __future__ import annotations

import pandas as pd


def missing_report(df: pd.DataFrame) -> pd.DataFrame:
    """จำนวนและเปอร์เซ็นต์ค่าว่างต่อคอลัมน์ เรียงมากไปน้อย"""
    missing = df.isna().sum()
    report = pd.DataFrame(
        {
            "n_missing": missing.astype(int),
            "pct": (missing / len(df) * 100).round(2) if len(df) else missing * 0,
        }
    )
    return report[report["n_missing"] > 0].sort_values("n_missing", ascending=False)


def missing_mask(series: pd.Series) -> pd.Series:
    """mask ของค่าว่างรวมทั้งข้อความว่างเปล่าหรือช่องว่างล้วน"""
    return series.isna() | series.astype("string").str.strip().eq("").fillna(False)


def fill_unknown(series: pd.Series, value: object = "Unknown") -> pd.Series:
    """เติมค่าว่างด้วยค่าที่กำหนด คืน Series ใหม่ ไม่แก้ของเดิม"""
    return series.fillna(value)
