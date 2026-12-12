"""ตรวจและจัดรูปเบอร์โทรศัพท์ไทย"""

from __future__ import annotations

import re

import pandas as pd

# รับได้ทั้ง 0812345678, 081-234-5678, 081 234 5678, (081) 234-5678,
# และ +66 / 0066 ที่ตัด 0 หน้าออกแล้ว
_TH_DIGITS = re.compile(r"^(?:\+66|0066|0)(\d{8,9})$")

# มือถือ 0[689] + 8 ตัว บ้าน 0[2-7] + 7 ตัว
_TH_LOCAL = re.compile(r"^0(?:[689]\d{8}|[2-7]\d{7})$")


def _digits(series: pd.Series) -> pd.Series:
    text = series.astype("string").str.strip()
    text = text.str.replace(r"[\s().-]", "", regex=True)
    return text


def phone_mask(series: pd.Series) -> pd.Series:
    """True คือเบอร์ไทยที่ใช้ได้ทั้งมือถือและบ้าน รับทั้งรูปแบบที่มีขีดช่องว่าง"""
    digits = _digits(series)
    national = digits.str.extract(_TH_DIGITS, expand=False)
    normalized = "0" + national
    return normalized.str.match(_TH_LOCAL.pattern, na=False)


def phone_normalize(series: pd.Series) -> pd.Series:
    """จัดรูปเป็นเลขติดกัน 10 ตัวขึ้นต้น 0 แถวที่ไม่ใช่เบอร์ไทยคืน NA"""
    digits = _digits(series)
    national = digits.str.extract(_TH_DIGITS, expand=False)
    normalized = "0" + national
    ok = normalized.str.match(_TH_LOCAL.pattern, na=False)
    return normalized.where(ok, other=pd.NA)
