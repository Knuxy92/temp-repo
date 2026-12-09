"""Dataset configuration for the cleaning pipeline.

Everything that is specific to one dataset lives here: where the raw file is,
the schema, the category domains, and the equation. Point the pipeline at a new
dataset by editing this file and dropping in a new CSV — no other file needs to
change.
"""

from __future__ import annotations

from pathlib import Path

CLEANING_ROOT = Path(__file__).resolve().parents[1]

DATASET_NAME = "supermarket_sales"

RAW_PATH = CLEANING_ROOT / "data" / "supermarket_sales.csv"
OUTPUT_DIR = CLEANING_ROOT / "output"
SAMPLE_DIR = CLEANING_ROOT / "data" / "sample"

SCHEMA_COLUMNS = [
    "Invoice ID",
    "Branch",
    "City",
    "Customer type",
    "Gender",
    "Product line",
    "Unit price",
    "Quantity",
    "Tax 5%",
    "Total",
    "Date",
    "Time",
    "Payment",
    "cogs",
    "gross margin percentage",
    "gross income",
    "Rating",
]

KEY_COLUMNS = ["Invoice ID"]
BUSINESS_KEY_COLUMNS = [column for column in SCHEMA_COLUMNS if column not in KEY_COLUMNS]
CATEGORY_COLUMNS = ["Branch", "City", "Customer type", "Gender", "Product line", "Payment"]
NUMERIC_COLUMNS = [
    "Unit price",
    "Quantity",
    "Tax 5%",
    "Total",
    "cogs",
    "gross margin percentage",
    "gross income",
    "Rating",
]
INTEGER_COLUMNS = ["Quantity"]
DATE_COLUMNS = ["Date"]

FLAG_COLUMNS = ["issue_flag", "issue_count"]

COLUMN_UNITS = {
    "Invoice ID": "คีย์หลัก รูปแบบ 000-00-0000",
    "Branch": "A, B, C",
    "City": "Yangon, Naypyitaw, Mandalay",
    "Customer type": "Member, Normal",
    "Gender": "Female, Male",
    "Product line": "6 หมวดสินค้า",
    "Unit price": "หน่วยเงินตามต้นทาง",
    "Quantity": "ชิ้น",
    "Tax 5%": "หน่วยเงินตามต้นทาง",
    "Total": "หน่วยเงินตามต้นทาง",
    "Date": "วันที่รูปแบบ M/D/YYYY",
    "Time": "เวลารูปแบบ HH:MM",
    "Payment": "Cash, Credit card, Ewallet",
    "cogs": "หน่วยเงินตามต้นทาง",
    "gross margin percentage": "เปอร์เซ็นต์ ค่าคงที่ 4.761904762",
    "gross income": "หน่วยเงินตามต้นทาง",
    "Rating": "คะแนน 4.0 ถึง 10.0",
    "issue_flag": "True หรือ False",
    "issue_count": "จำนวนช่องที่เป็นศูนย์หรือติดลบ",
}

COLUMN_NOTES = {
    "Invoice ID": "หมายเลขใบเสร็จจากต้นทาง ใช้ตรวจย้อนกลับไปยังแถวดิบได้",
    "Branch": "สาขาที่ขาย",
    "City": "เมืองของสาขา",
    "Customer type": "ประเภทลูกค้า สมาชิกหรือทั่วไป",
    "Gender": "เพศของลูกค้า",
    "Product line": "หมวดสินค้าที่ขาย",
    "Unit price": "ราคาต่อหน่วยก่อนคิดภาษี",
    "Quantity": "จำนวนชิ้นที่ขาย",
    "Tax 5%": "ภาษีมูลค่าเพิ่ม 5 เปอร์เซ็นต์ของ cogs",
    "Total": "ยอดรวมที่ลูกค้าจ่าย รวมภาษี",
    "Date": "วันที่ขาย",
    "Time": "เวลาที่ขาย",
    "Payment": "วิธีชำระเงิน",
    "cogs": "ต้นทุนสินค้าที่ขาย คำนวณจากราคาต่อหน่วยคูณจำนวน",
    "gross margin percentage": "อัตรากำไรขั้นต้น ค่าคงที่ทุกแถว",
    "gross income": "กำไรขั้นต้น เท่ากับภาษี 5 เปอร์เซ็นต์",
    "Rating": "คะแนนความพึงพอใจของลูกค้า",
    "issue_flag": "ธงว่าแถวนี้มีค่าตัวเลขที่ไม่เป็นบวก",
    "issue_count": "จำนวนช่องที่เป็นศูนย์หรือติดลบ",
}

KEY_MISSING_LIMIT = 0.01
FEATURE_MISSING_LIMIT = 0.05

IQR_MULTIPLIER = 1.5
TOTAL_TOLERANCE = 0.01

CANONICAL_DOMAINS = {
    "Branch": ["A", "B", "C"],
    "City": ["Yangon", "Naypyitaw", "Mandalay"],
    "Customer type": ["Member", "Normal"],
    "Gender": ["Female", "Male"],
    "Product line": [
        "Electronic accessories",
        "Fashion accessories",
        "Food and beverages",
        "Health and beauty",
        "Home and lifestyle",
        "Sports and travel",
    ],
    "Payment": ["Cash", "Credit card", "Ewallet"],
}

DOMAIN_FIXES = {
    "Branch": {
        "a": "A",
        "b": "B",
        "c": "C",
    },
    "City": {
        "yangon": "Yangon",
        "naypyitaw": "Naypyitaw",
        "mandalay": "Mandalay",
    },
    "Customer type": {
        "member": "Member",
        "normal": "Normal",
    },
    "Gender": {
        "female": "Female",
        "male": "Male",
    },
    "Product line": {
        "electronic accessories": "Electronic accessories",
        "fashion accessories": "Fashion accessories",
        "food and beverages": "Food and beverages",
        "health and beauty": "Health and beauty",
        "home and lifestyle": "Home and lifestyle",
        "sports and travel": "Sports and travel",
    },
    "Payment": {
        "cash": "Cash",
        "credit card": "Credit card",
        "ewallet": "Ewallet",
    },
}

# This dataset has no equation that ties a recorded total to recoverable
# dimensions, so the recovery stage is skipped by the pipeline. The flag
# columns still watch every numeric column for impossible non-positive values.
EQUATION_COLUMNS: dict[str, object] = {}

RECOVERABLE_COLUMNS: list[str] = []
POSITIVE_COLUMNS = [
    "Unit price",
    "Quantity",
    "Tax 5%",
    "Total",
    "cogs",
    "gross margin percentage",
    "gross income",
    "Rating",
]
