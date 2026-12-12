"""ทำความสะอาดข้อความ จัดการช่องว่างอักขระแปลกและชื่อที่ encoding เสีย"""

from __future__ import annotations

import unicodedata

import pandas as pd

_REPLACEMENT_CHAR = "\ufffd"


def strip_all(series: pd.Series) -> pd.Series:
    """ตัดช่องว่างหัวท้ายรวมทั้ง NBSP กับ zero-width space"""
    cleaned = series.astype("string").str.replace("\u00a0", " ", regex=False)
    cleaned = cleaned.str.replace("\u200b", "", regex=False)
    return cleaned.str.strip()


def collapse_spaces(series: pd.Series) -> pd.Series:
    """ยุบช่องว่างซ้ำกลางข้อความเหลือช่องเดียว"""
    return series.astype("string").str.replace(r"\s+", " ", regex=True).str.strip()


def normalize_unicode(series: pd.Series) -> pd.Series:
    """จัดรูป unicode เป็น NFC ให้ตัวอักษรไทยที่สะกดซ้อนเหมือนกันเท่ากันจริง"""
    return series.map(
        lambda value: unicodedata.normalize("NFC", value) if isinstance(value, str) else value
    )


def remove_replacement_char(series: pd.Series) -> pd.Series:
    """ตัดอักขระ U+FFFD ที่ตกค้างจากการถอดรหัสผิด"""
    return series.astype("string").str.replace(_REPLACEMENT_CHAR, "", regex=False)


def flag_corrupt_text(series: pd.Series) -> pd.Series:
    """True คือข้อความที่มี U+FFFD ปนอยู่ ใช้ติด Flag แทนการลบ"""
    return series.astype("string").str.contains(_REPLACEMENT_CHAR, na=False)
