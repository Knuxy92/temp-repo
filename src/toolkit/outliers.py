"""หาค่าผิดปกติด้วย IQR หรือ z-score คืน mask อย่างเดียว การตัดสินใจเป็นของผู้เรียก"""

from __future__ import annotations

import pandas as pd


def iqr_bounds(series: pd.Series, k: float = 1.5) -> tuple[float, float]:
    """ขอบล่างกับบนจาก Q1 - k*IQR และ Q3 + k*IQR คิดจากค่าที่ไม่ว่าง"""
    clean = series.dropna()
    q1 = clean.quantile(0.25)
    q3 = clean.quantile(0.75)
    iqr = q3 - q1
    return float(q1 - k * iqr), float(q3 + k * iqr)


def iqr_mask(series: pd.Series, k: float = 1.5) -> pd.Series:
    """True คือค่านอกขอบ IQR ค่าว่างไม่นับเป็น outlier"""
    low, high = iqr_bounds(series, k)
    return (series < low) | (series > high)


def zscore_mask(series: pd.Series, k: float = 3.0) -> pd.Series:
    """True คือ |z| > k โดยคิด std แบบ population ค่าว่างไม่นับ"""
    clean = series.dropna()
    mean = clean.mean()
    std = clean.std(ddof=0)
    if std == 0:
        return pd.Series(False, index=series.index)
    z = (series - mean) / std
    return z.abs() > k
