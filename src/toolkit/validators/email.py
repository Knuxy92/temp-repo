"""ตรวจรูปแบบ email"""

from __future__ import annotations

import re

import pandas as pd

# โครงร่างจริง ๆ ที่ใช้กัน ไม่ไล่ตาม RFC ฉบับเต็ม คือ local@domain.tld
# ไม่รับช่องว่าง ไม่รับ @ ซ้ำ และ tld ต้องเป็นตัวอักษรอย่างน้อย 2 ตัว
_EMAIL = re.compile(
    r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$"
)


def email_mask(series: pd.Series) -> pd.Series:
    """True คือรูปแบบ email ที่ใช้ได้ ค่าว่างเป็น False"""
    return series.astype("string").str.strip().str.match(_EMAIL, na=False)


def extract_domain(series: pd.Series) -> pd.Series:
    """คืนส่วนโดเมนหลัง @ เป็นตัวพิมพ์เล็ก แถวที่ไม่มี @ คืน NA"""
    text = series.astype("string").str.strip()
    domain = text.str.extract(r"@([A-Za-z0-9.-]+)$", expand=False)
    return domain.str.lower()
