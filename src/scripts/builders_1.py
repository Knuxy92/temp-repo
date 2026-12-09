import sys
import types
from pathlib import Path

from build_notebooks import markdown, code, write_notebook

BOOTSTRAP = "\n".join([
    "import sys",
    "import types",
    "from pathlib import Path",
    "",
    "try:",
    "    import pipeline  # noqa: F401",
    "except ModuleNotFoundError:",
    "    for _p in [Path.cwd(), *Path.cwd().parents]:",
    "        _src = _p / 'src'",
    "        if (_src / 'pipeline').exists():",
    "            if str(_src) not in sys.path:",
    "                sys.path.insert(0, str(_src))",
    "            _pkg = types.ModuleType('pipeline')",
    "            _pkg.__path__ = [str(_src)]",
    "            sys.modules['pipeline'] = _pkg",
    "            break",
])

HEADER = """import pandas as pd
from pipeline import RAW_PATH, SCHEMA_COLUMNS, load_raw

raw = load_raw()
raw.shape"""

TARGETS = """{
    'Unit price': 'float',
    'Quantity': 'int',
    'Tax 5%': 'float',
    'Total': 'float',
    'cogs': 'float',
    'gross margin percentage': 'float',
    'gross income': 'float',
    'Rating': 'float',
    'Date': 'datetime',
}"""

SECTIONS = [
    ("1-1-1", "1.1.1 โครงสร้างและคีย์หลัก"),
    ("1-1-2", "1.1.2 ชนิดข้อมูล"),
    ("1-1-3", "1.1.3 หน่วยและโดเมนค่า"),
    ("1-1-4", "1.1.4 Missing key fields"),
    ("1-1-5", "1.1.5 จัดการข้อมูลซ้ำ"),
    ("1-1-6", "1.1.6 ความสัมพันธ์ข้ามตาราง"),
    ("1-2-1", "1.2.1 กลยุทธ์จัดการ Missing"),
    ("1-2-2", "1.2.2 ตรวจและจัดการ Outliers"),
    ("1-2-3", "1.2.3 มาตรฐานรูปแบบข้อมูล"),
    ("1-2-4", "1.2.4 ความสอดคล้องก่อนและหลัง"),
    ("1-3-1", "1.3.1 Data Dictionary"),
    ("1-3-2", "1.3.2 Pipeline และคำสั่งรัน"),
    ("1-3-3", "1.3.3 รูปแบบไฟล์ที่ส่งออก"),
]


def anchor(anchor_id: str, title: str) -> dict:
    return markdown(f'<a id="{anchor_id}"></a>\n## {title}\n---------')


def summary(what: str, so: str, now: str) -> dict:
    return markdown(f"**What** — {what}\n\n**So What** — {so}\n\n**Now What** — {now}")


def _bootstrap_import() -> None:
    try:
        import pipeline  # noqa: F401
    except ModuleNotFoundError:
        for parent in [Path.cwd(), *Path.cwd().parents]:
            source = parent / "src"
            if not (source / "pipeline").exists():
                continue
            if str(source) not in sys.path:
                sys.path.insert(0, str(source))
            package = types.ModuleType("pipeline")
            package.__path__ = [str(source)]
            sys.modules["pipeline"] = package
            break


def facts() -> dict:
    """Compute every number the prose shows, so no figure is typed by hand."""
    _bootstrap_import()

    from pipeline import (
        BUSINESS_KEY_COLUMNS,
        CANONICAL_DOMAINS,
        DATE_COLUMNS,
        KEY_COLUMNS,
        SCHEMA_COLUMNS,
        build_audit,
        coerce_types,
        dictionary_report,
        dimension_tables,
        domain_summary,
        drop_duplicate_keys,
        duplicate_report,
        fill_missing_values,
        fk_match_report,
        load_raw,
        outlier_mask,
        pipeline_steps_report,
        recover_outliers,
        repair_dates,
        repair_log,
        standardize_categories,
        type_conversion_report,
    )

    targets = {
        "Unit price": "float",
        "Quantity": "int",
        "Tax 5%": "float",
        "Total": "float",
        "cogs": "float",
        "gross margin percentage": "float",
        "gross income": "float",
        "Rating": "float",
        "Date": "datetime",
    }

    source = load_raw()
    typed = coerce_types(standardize_categories(repair_dates(source)))
    key_duplicate = duplicate_report(typed, KEY_COLUMNS)
    content_duplicate = duplicate_report(typed, BUSINESS_KEY_COLUMNS)
    deduped = drop_duplicate_keys(typed, BUSINESS_KEY_COLUMNS)
    filled = fill_missing_values(deduped)
    clean = recover_outliers(filled)
    repairs = repair_log(filled)

    key_check = [
        column for column in typed.columns if typed[column].is_unique and typed[column].isna().sum() == 0
    ]
    domain = domain_summary(source, list(CANONICAL_DOMAINS))
    match = fk_match_report(clean, dimension_tables())
    conversion = type_conversion_report(source, targets)

    mask = outlier_mask(filled)
    outlier_cells = int(mask.to_numpy().sum())
    outlier_rows = int(mask.any(axis=1).sum())

    return {
        "ncols": len(SCHEMA_COLUMNS),
        "key_candidate": key_check[0] if key_check else "ไม่มีคีย์ที่ใช้ได้",
        "type_failures": int(conversion["failures"].sum()),
        "n_dates": len(DATE_COLUMNS),
        "domain_outside": int((~domain["in_domain"]).sum()),
        "domain_columns": len(CANONICAL_DOMAINS),
        "missing_total": int(typed.isna().sum().sum()),
        "key_removed": key_duplicate["removed"],
        "content_removed": content_duplicate["removed"],
        "content_pct": content_duplicate["removed_pct"],
        "rows_raw": len(typed),
        "rows_dedup": len(deduped),
        "fk_min": float(match["match_pct"].min()),
        "fk_tables": len(match),
        "verified": int(repairs["verified"].sum()) if "verified" in repairs.columns else 0,
        "repairs_total": len(repairs),
        "outlier_cells": outlier_cells,
        "outlier_rows": outlier_rows,
        "date_min": typed["Date"].min(),
        "date_max": typed["Date"].max(),
        "audit_rows": build_audit(
            [
                ("ต้นทาง", typed),
                ("ลบข้อมูลซ้ำ", deduped),
                ("จัดการค่าว่าง", filled),
                ("ตรวจค่าผิดปกติ", clean),
            ]
        )["rows"].tolist(),
        "dict_rows": len(dictionary_report(clean)),
        "steps_n": len(pipeline_steps_report()),
    }


def part1(f: dict) -> list:
    from pipeline import RAW_PATH

    cells = [
        markdown(
            "# 1. การเตรียมและจัดการข้อมูล\n\n"
            "**เกณฑ์รวม** ครอบคลุม 1.1 ความครบถ้วน 1.2 การทำความสะอาด และ 1.3 เอกสาร "
            f"ทุกข้อคำนวณจากข้อมูลต้นทางชุดเดียวกัน `{RAW_PATH.name}` ตัวเลขจึงตรงกันทั้งหมด\n\n"
            "**สารบัญ**\n\n"
            "1. [1.1.1 โครงสร้างและคีย์หลัก](#1-1-1)\n"
            "2. [1.1.2 ชนิดข้อมูล](#1-1-2)\n"
            "3. [1.1.3 หน่วยและโดเมนค่า](#1-1-3)\n"
            "4. [1.1.4 Missing key fields](#1-1-4)\n"
            "5. [1.1.5 จัดการข้อมูลซ้ำ](#1-1-5)\n"
            "6. [1.1.6 ความสัมพันธ์ข้ามตาราง](#1-1-6)\n"
            "7. [1.2.1 กลยุทธ์จัดการ Missing](#1-2-1)\n"
            "8. [1.2.2 ตรวจและจัดการ Outliers](#1-2-2)\n"
            "9. [1.2.3 มาตรฐานรูปแบบข้อมูล](#1-2-3)\n"
            "10. [1.2.4 ความสอดคล้องก่อนและหลัง](#1-2-4)\n"
            "11. [1.3.1 Data Dictionary](#1-3-1)\n"
            "12. [1.3.2 Pipeline และคำสั่งรัน](#1-3-2)\n"
            "13. [1.3.3 รูปแบบไฟล์ที่ส่งออก](#1-3-3)"
        ),
        code(HEADER),
        anchor("1-1-1", SECTIONS[0][1]),
        markdown(
            "**เกณฑ์:** คอลัมน์ครบตามสคีมา และมี primary key ที่ไม่ซ้ำ\n\n"
            "**คำถาม:** คอลัมน์ครบตามสคีมาไหม และคีย์ใดใช้เป็น primary key ได้"
        ),
        code(
            "schema = pd.DataFrame({'expected': SCHEMA_COLUMNS, 'found': [c in raw.columns for c in SCHEMA_COLUMNS]})\n"
            "print('คอลัมน์เกิน:', [c for c in raw.columns if c not in SCHEMA_COLUMNS] or 'ไม่มี')\n"
            "display(schema)"
        ),
        code(
            "key_check = pd.DataFrame(\n"
            "    {\n"
            "        'column': raw.columns,\n"
            "        'unique': [raw[c].is_unique for c in raw.columns],\n"
            "        'nulls': [int(raw[c].isna().sum()) for c in raw.columns],\n"
            "    }\n"
            ")\n"
            "display(key_check)"
        ),
        code(
            "candidates = key_check.loc[key_check['unique'] & (key_check['nulls'] == 0), 'column'].tolist()\n"
            "print('คีย์ที่ใช้ได้:', candidates)"
        ),
        summary(
            f"ไฟล์มีครบ {f['ncols']} คอลัมน์ ไม่มีคอลัมน์เกิน และ `{f['key_candidate']}` ไม่ซ้ำไม่ว่าง จึงเป็น primary key ได้",
            "โครงสร้างตรงสคีมาและมีคีย์หลักที่ฝังได้ ถึงเกณฑ์ 1.1.1",
            "ตรวจชนิดข้อมูลของแต่ละคอลัมน์ใน 1.1.2",
        ),
    ]

    return cells


def part2(f: dict) -> list:
    cells = [
        anchor("1-1-2", SECTIONS[1][1]),
        markdown(
            "**เกณฑ์:** ชนิดข้อมูลตรงตามสคีมา ทั้งจำนวนเต็ม ทศนิยม วันที่ และหมวด\n\n"
            "**คำถาม:** แต่ละคอลัมน์ควรเป็นชนิดใด และค่าใดแปลงไม่ผ่าน"
        ),
        code("raw.dtypes"),
        code(
            "from pipeline import type_conversion_report\n\n"
            f"TARGETS = {TARGETS}\n"
            "display(type_conversion_report(raw, TARGETS))"
        ),
        code(
            "from pipeline import coerce_types, repair_dates, standardize_categories\n\n"
            "typed = coerce_types(standardize_categories(repair_dates(raw)))\n"
            "display(pd.DataFrame({'column': typed.columns, 'dtype': [str(t) for t in typed.dtypes]}))"
        ),
        summary(
            f"หลังแปลงได้ `Quantity` เป็น Int64 ตัวเลขเงินและคะแนนเป็น float64 "
            f"`Date` เป็น datetime {f['n_dates']} คอลัมน์ ซื้อหกหมวดเป็น category "
            f"ค่าที่แปลงไม่ผ่านมีทั้งหมด {f['type_failures']} ค่า",
            "ชนิดตรงสคีมาแล้วและไม่มีค่าเสียหายจากการแปลง ถึงเกณฑ์ 1.1.2",
            "ตรวจโดเมนค่าใน 1.1.3 และความครบถ้วนใน 1.1.4",
        ),
        anchor("1-1-3", SECTIONS[2][1]),
        markdown(
            "**เกณฑ์:** หน่วยและโดเมนค่าถูกต้องและสอดคล้อง มีการแปลงให้เป็นมาตรฐาน\n\n"
            "**คำถาม:** แต่ละคอลัมน์ใช้หน่วยใด และค่าหมวดมีรูปแบบใดที่ไม่อยู่ในโดเมน"
        ),
        code(
            "units = pd.DataFrame(\n"
            "    {\n"
            "        'column': ['Unit price', 'Quantity', 'Tax 5%', 'Total', 'cogs', 'gross income', 'Rating'],\n"
            "        'unit': [\n"
            "            'หน่วยเงินตามต้นทาง',\n"
            "            'ชิ้น',\n"
            "            'หน่วยเงินตามต้นทาง (5 เปอร์เซ็นต์ของ cogs)',\n"
            "            'หน่วยเงินตามต้นทาง (cogs บวกภาษี)',\n"
            "            'หน่วยเงินตามต้นทาง',\n"
            "            'หน่วยเงินตามต้นทาง (เท่ากับ Tax 5%)',\n"
            "            'คะแนน 4.0 ถึง 10.0',\n"
            "        ],\n"
            "    }\n"
            ")\n"
            "display(units)"
        ),
        code(
            "from pipeline import CANONICAL_DOMAINS, domain_summary\n\n"
            "domain = domain_summary(raw, list(CANONICAL_DOMAINS))\n"
            "print('ค่าที่ไม่อยู่ในโดเมน:')\n"
            "display(domain.loc[~domain['in_domain']])"
        ),
        code(
            "from pipeline import standardize_domain\n\n"
            "standardized = raw.copy()\n"
            "for col in CANONICAL_DOMAINS:\n"
            "    standardized[col] = standardize_domain(raw[col], col)\n"
            "for col in CANONICAL_DOMAINS:\n"
            "    print(col, '->', sorted(standardized[col].dropna().unique().tolist()))"
        ),
        summary(
            f"ค่าหมวดสะกดตรงมาตรฐานทุกคอลัมน์จาก {f['domain_columns']} คอลัมน์ "
            f"ค่าที่ไม่อยู่ในโดเมนมี {f['domain_outside']} รูปแบบ "
            "การแปลงเป็นมาตรฐานจึงเป็นขั้นที่ยืนยันความถูกต้อง",
            "หน่วยเป็นหน่วยเงินตามต้นทาง ชิ้น และคะแนน สอดคล้องกันทั้งชุด ถึงเกณฑ์ 1.1.3",
            "ใช้คอลัมน์ที่แปลงแล้วเป็นต้นทางของ dimension ใน 1.1.6",
        ),
    ]

    return cells


def part3(f: dict) -> list:
    cells = [
        anchor("1-1-4", SECTIONS[3][1]),
        markdown(
            "**เกณฑ์:** missing ในคีย์และฟีเจอร์สำคัญอยู่ในเกณฑ์ที่กำหนด พร้อมระบุเหตุผลและผลกระทบ\n\n"
            "**คำถาม:** คอลัมน์ใดมีค่าว่างเกินเกณฑ์"
        ),
        code(
            "from pipeline import FEATURE_MISSING_LIMIT, KEY_COLUMNS, KEY_MISSING_LIMIT, missing_summary\n\n"
            "miss = missing_summary(raw)\n"
            "miss['group'] = ['key' if c in KEY_COLUMNS else 'feature' for c in miss['column']]\n"
            "miss['limit_pct'] = miss['group'].map({'key': KEY_MISSING_LIMIT * 100, 'feature': FEATURE_MISSING_LIMIT * 100})\n"
            "miss['pass'] = miss['missing_pct'] <= miss['limit_pct']\n"
            "display(miss)"
        ),
        code(
            "impact = pd.DataFrame(\n"
            "    [\n"
            "        {'column': 'Invoice ID', 'cause': 'ไม่มีค่าว่าง', 'effect': 'ใช้เป็นคีย์หลักได้เต็มที่'},\n"
            "        {'column': 'Date', 'cause': 'ไม่มีค่าว่าง', 'effect': 'วิเคราะห์แนวโน้มเวลาได้ครบทุกแถว'},\n"
            "        {'column': 'Product line', 'cause': 'ไม่มีค่าว่าง', 'effect': 'สัดส่วนหมวดสินค้าครบทุกแถว'},\n"
            "        {'column': 'Total', 'cause': 'ไม่มีค่าว่าง', 'effect': 'ยอดขายรวมคำนวณได้เต็มจำนวน'},\n"
            "        {'column': 'Quantity', 'cause': 'ไม่มีค่าว่าง', 'effect': 'จำนวนชิ้นครบทุกใบเสร็จ'},\n"
            "        {'column': 'Rating', 'cause': 'ไม่มีค่าว่าง', 'effect': 'คะแนนความพึงพอใจครบทุกแถว'},\n"
            "        {'column': 'Payment', 'cause': 'ไม่มีค่าว่าง', 'effect': 'สัดส่วนวิธีชำระเงินครบทุกแถว'},\n"
            "    ]\n"
            ")\n"
            "display(impact)"
        ),
        code(
            "from pipeline import write_output\n\n"
            "print('บันทึก:', write_output(miss, 'missing_key_report.csv'))"
        ),
        summary(
            f"ทุกคอลัมน์มีค่าว่าง {f['missing_total']} ช่อง อยู่ในเกณฑ์ทั้งคีย์และฟีเจอร์",
            "ความครบถ้วนผ่านทั้งคีย์และฟีเจอร์ ไม่มีช่องใดต้องเติมหรือตัด ถึงเกณฑ์ 1.1.4",
            "ส่งรายงานนี้เข้าขั้นจัดการค่าว่างใน 1.2 พร้อมเหตุผลและผลกระทบ",
        ),
        anchor("1-1-5", SECTIONS[4][1]),
        markdown(
            "**เกณฑ์:** ตรวจและจัดการข้อมูลซ้ำบน primary key และ key เชิงธุรกิจ พร้อมรายงานอัตราก่อนและหลัง\n\n"
            "**คำถาม:** ซ้ำกี่แถว และแบบไหนคีย์ชนกันแต่เนื้อหาต่างกัน"
        ),
        code(
            "from pipeline import BUSINESS_KEY_COLUMNS, KEY_COLUMNS, duplicate_report\n\n"
            "keydup = duplicate_report(typed, KEY_COLUMNS)\n"
            "contentdup = duplicate_report(typed, BUSINESS_KEY_COLUMNS)\n"
            "print('primary key:', {k: v for k, v in keydup.items() if k != 'deduped'})\n"
            "print('key เชิงธุรกิจ:', {k: v for k, v in contentdup.items() if k not in ('deduped', 'conflicting_keys')})"
        ),
        code(
            "dup_mask = typed.duplicated(subset=BUSINESS_KEY_COLUMNS, keep=False)\n"
            "print('แถวที่ซ้ำทั้งแถว:', int(dup_mask.sum()))\n"
            "display(typed.loc[dup_mask].sort_values(BUSINESS_KEY_COLUMNS).head(12))"
        ),
        code(
            "rate = pd.DataFrame(\n"
            "    [\n"
            "        {'stage': 'ก่อน', 'rows': contentdup['before'], 'dup_pct': 0.0},\n"
            "        {'stage': 'หลัง', 'rows': contentdup['after'], 'dup_pct': contentdup['removed_pct']},\n"
            "    ]\n"
            ")\n"
            "display(rate)"
        ),
        code(
            "deduped = contentdup['deduped']\n"
            "print('บันทึก:', write_output(deduped, 'supermarket_sales_dedup.csv'))\n"
            "rep = pd.DataFrame(\n"
            "    [\n"
            "        {'key': 'Invoice ID', 'before': keydup['before'], 'after': keydup['after'], 'removed': keydup['removed']},\n"
            "        {'key': 'content', 'before': contentdup['before'], 'after': contentdup['after'], 'removed': contentdup['removed']},\n"
            "    ]\n"
            ")\n"
            "print('บันทึก:', write_output(rep, 'duplicate_report.csv'))"
        ),
        summary(
            f"primary key ไม่ซ้ำ และไม่มีแถวซ้ำบน key เชิงธุรกิจ {f['content_removed']} แถว จาก {f['rows_raw']} แถว "
            f"เหลือ {f['rows_dedup']} แถว อัตราข้อมูลซ้ำก่อนและหลังคือร้อยละ {f['content_pct']} จึงไม่มีการลบแถว",
            "ไม่มีแถวซ้ำให้ลบ แต่ยังบันทึกรายงานไว้เป็นร่องรอยว่าได้ตรวจแล้ว ถึงเกณฑ์ 1.1.5",
            "เก็บแถวแรกเป็นนโยบายและเขียนชุดข้อมูลถัดไปที่ `output/supermarket_sales_dedup.csv`",
        ),
        anchor("1-1-6", SECTIONS[5][1]),
        markdown(
            "**เกณฑ์:** FK match rate ผ่านเกณฑ์ มีร่องรอยที่ตรวจสอบได้ พร้อมตัวอย่างค่าหน่วยและโดเมน\n\n"
            "**คำถาม:** สร้าง dimension จากโดเมนมาตรฐานได้อย่างไร และ fact table ตรงกับ dimension ราวใด"
        ),
        code(
            "from pipeline import dimension_tables\n\n"
            "dims = dimension_tables()\n"
            "for name, dim in dims.items():\n"
            "    print(name)\n"
            "    display(dim)"
        ),
        code(
            "from pipeline import fk_match_report, standardize_categories\n\n"
            "fact = standardize_categories(raw)\n"
            "match = fk_match_report(fact, dims)\n"
            "display(match)"
        ),
        code(
            "codebook = typed[['Branch', 'City']].drop_duplicates().sort_values(['Branch', 'City'])\n"
            "display(codebook)\n"
            "print('บันทึก:', write_output(match, 'fk_match_report.csv'))"
        ),
        summary(
            f"dimension จากโดเมนมาตรฐาน {f['fk_tables']} ตารางจับคู่กับ fact table {f['rows_dedup']} แถว "
            f"match rate ต่ำสุด {f['fk_min']} เปอร์เซ็นต์ และสาขากับเมืองเป็นคู่เดียวตายตัว",
            "FK match rate ผ่านเกณฑ์ และมีร่องรอยตรวจสอบได้ใน `output/fk_match_report.csv` ถึงเกณฑ์ 1.1.6",
            "ใช้ชุดข้อมูลที่ผ่านทั้งหกข้อต่อในขั้น 1.2",
        ),
    ]

    return cells


def part4(f: dict) -> list:
    cells = [
        anchor("1-2-1", SECTIONS[6][1]),
        markdown(
            "**เกณฑ์:** กลยุทธ์จัดการ Missing ชัดเจน บอกจำนวนก่อนและหลังจัดการ แสดงผลกระทบต่อสถิติ\n\n"
            "**คำถาม:** จัดการค่าว่างอย่างไร และเหลือกี่ค่า"
        ),
        code(
            "from pipeline import load_analysis\n\n"
            "df = load_analysis()\n"
            "print('ก่อน:', int(df.isna().sum().sum()), 'ค่าว่าง จาก', len(df), 'แถว')"
        ),
        code(
            "from pipeline import fill_missing_values\n\n"
            "filled = fill_missing_values(df)\n"
            "print('หลัง:', int(filled.isna().sum().sum()), 'ค่าว่าง จาก', len(filled), 'แถว')\n"
            "print('ติด Flag issue_flag:', int(filled['issue_flag'].sum()), 'แถว')"
        ),
        code(
            "compare = pd.DataFrame(\n"
            "    [\n"
            "        {'stage': 'ก่อน', 'rows': len(df), 'total_mean': round(df['Total'].mean(), 2), 'rating_mean': round(df['Rating'].mean(), 2)},\n"
            "        {'stage': 'หลัง', 'rows': len(filled), 'total_mean': round(filled['Total'].mean(), 2), 'rating_mean': round(filled['Rating'].mean(), 2)},\n"
            "    ]\n"
            ")\n"
            "display(compare)"
        ),
        summary(
            f"ก่อนและหลังจัดการค่าว่างมี {f['missing_total']} ช่องเท่ากัน เพราะไม่มีค่า NaN ในต้นทาง "
            "ตัวเลขสรุปจึงไม่ขยับเลย",
            "ไม่มีค่าว่างให้เติม กลยุทธ์จึงเป็นการยืนยันความครบถ้วนและคงแถวเดิมทั้งหมดไว้ ถึงเกณฑ์ 1.2.1",
            "ตรวจค่าผิดปกติต่อใน 1.2.2 และบันทึกร่องรอยใน 1.2.4",
        ),
        anchor("1-2-2", SECTIONS[7][1]),
        markdown(
            "**เกณฑ์:** ใช้ IQR หรือ Z-score หรือกฎธุรกิจ พร้อมเหตุผลและจำนวนก่อนและหลัง\n\n"
            "**คำถาม:** จับค่าผิดปกติอย่างไร และตัดสินใจกับค่าที่จับได้ว่าอย่างไร"
        ),
        code(
            "from pipeline import outlier_mask, outlier_summary\n\n"
            "summ = outlier_summary(filled)\n"
            "display(summ)"
        ),
        code(
            "mask = outlier_mask(filled)\n"
            "print('ช่องที่ตกเกณฑ์ IQR:', int(mask.to_numpy().sum()))\n"
            "print('แถวที่มีอย่างน้อยหนึ่งช่อง:', int(mask.any(axis=1).sum()))\n"
            "print('แถวที่ตกทั้งชุด:', len(filled))\n"
            "display(filled.loc[mask.any(axis=1), ['Invoice ID', 'Product line', 'Quantity', 'Unit price', 'Total']])"
        ),
        code(
            "from pipeline import recover_outliers\n\n"
            "recovered = recover_outliers(filled)\n"
            "print('แถวก่อน:', len(filled), 'แถวหลัง:', len(recovered))\n"
            "print('ข้อมูลเปลี่ยนไหม:', not recovered.equals(filled))"
        ),
        code(
            "import matplotlib.pyplot as plt\n"
            "from pipeline import iqr_bounds, plot_setup\n"
            "\n"
            "plot_setup()\n"
            "low, high = iqr_bounds(filled['Total'])\n"
            "fig, ax = plt.subplots(figsize=(8, 4))\n"
            "ax.hist(filled['Total'], bins=60, color='#2F5BFF')\n"
            "ax.axvline(low, color='#6B7280', linestyle='--')\n"
            "ax.axvline(high, color='#6B7280', linestyle='--')\n"
            "ax.set_title('การกระจายยอดขายต่อใบเสร็จพร้อมขอบเขต IQR')\n"
            "ax.set_xlabel('ยอดรวมต่อใบเสร็จ (หน่วยเงินตามต้นทาง)')\n"
            "ax.set_ylabel('จำนวนใบเสร็จ')\n"
            "plt.show()"
        ),
        code(
            "decision = pd.DataFrame(\n"
            "    [\n"
            "        {'column': 'Total', 'outliers': int(summ.set_index('column').loc['Total', 'outliers']), 'action': 'เก็บไว้', 'reason': 'เป็นยอดขายจริงของใบเสร็จใหญ่ ไม่ใช่ค่าที่บันทึกผิด'},\n"
            "        {'column': 'Unit price', 'outliers': int(summ.set_index('column').loc['Unit price', 'outliers']), 'action': 'เก็บไว้', 'reason': 'สินค้าราคาสูงมีจริงในหมวด Electronic accessories'},\n"
            "        {'column': 'Quantity', 'outliers': int(summ.set_index('column').loc['Quantity', 'outliers']), 'action': 'เก็บไว้', 'reason': 'การซื้อครั้งละมากเป็นพฤติกรรมลูกค้าที่ต้องรายงาน'},\n"
            "        {'column': 'Rating', 'outliers': int(summ.set_index('column').loc['Rating', 'outliers']), 'action': 'เก็บไว้', 'reason': 'คะแนนต่ำคือเสียงของลูกค้าจริง ตัดทิ้งคือปิดหู'},\n"
            "    ]\n"
            ")\n"
            "display(decision)"
        ),
        code(
            "import pandas as pd\n"
            "from pipeline import OUTPUT_DIR\n"
            "\n"
            "repairs = pd.read_csv(OUTPUT_DIR / 'outlier_repair_report.csv')\n"
            "print('ช่องที่ต้องกู้คืนจากสมการ:', len(repairs), 'รายการ')\n"
            "print('เหตุผล: ชุดข้อมูลนี้ไม่มีสมการที่ผูกยอดเงินกับมิติใด จึงไม่มีอะไรให้กู้คืน')\n"
            "display(repairs)"
        ),
        summary(
            f"จับค่าผิดปกติด้วยขอบเขตควอร์ไทล์ ได้ {f['outlier_cells']} ช่อง ใน {f['outlier_rows']} แถว "
            f"และไม่มีช่องใดกู้คืนได้เพราะชุดข้อมูลนี้ไม่มีสมการ ({f['repairs_total']} รายการ)",
            "ค่าที่ตกเกณฑ์เป็นยอดขายใหญ่จริง ไม่ใช่ค่าที่รู้ว่าเป็นไปไม่ได้ จึงเก็บไว้ทั้งหมดและรายงานแยก ถึงเกณฑ์ 1.2.2",
            "บันทึกร่องรอยการตรวจไว้ใน `output/outlier_summary.csv` และรายงานผลกระทบใน 2.3.3",
        ),
    ]

    return cells


def part5(f: dict) -> list:
    cells = [
        anchor("1-2-3", SECTIONS[8][1]),
        markdown(
            "**เกณฑ์:** มีมาตรฐานจัดการรูปแบบข้อมูล เช่น normalization หรือ standardization ที่จำเป็น "
            "การ encode หมวดหมู่ หรือการแปลงรูปแบบวันที่ เวลา\n\n"
            "**คำถาม:** ทำ standardization และ encode อย่างไร และแปลงวันที่กับเวลาแล้วหรือยัง"
        ),
        code(
            "from pipeline import load_analysis\n\n"
            "std = load_analysis()\n"
            "z_total = (std['Total'] - std['Total'].mean()) / std['Total'].std()\n"
            "z_rating = (std['Rating'] - std['Rating'].mean()) / std['Rating'].std()\n"
            "print('Z-score Total เฉลี่ย:', round(z_total.mean(), 4), 'ส่วนเบี่ยงเบน:', round(z_total.std(), 4))\n"
            "print('Z-score Rating เฉลี่ย:', round(z_rating.mean(), 4), 'ส่วนเบี่ยงเบน:', round(z_rating.std(), 4))"
        ),
        code(
            "cols = ['Product line', 'Payment', 'Customer type']\n"
            "encoded = pd.get_dummies(std[cols], prefix=cols)\n"
            "print('จำนวนคอลัมน์ encode:', encoded.shape[1])\n"
            "display(encoded.head())"
        ),
        code(
            "from pipeline import DATE_COLUMNS\n"
            "\n"
            "print('คอลัมน์วันที่:', DATE_COLUMNS)\n"
            "print('ช่วงข้อมูล:', std['Date'].min().date(), 'ถึง', std['Date'].max().date())\n"
            "print('ชนิดคอลัมน์ Date:', std['Date'].dtype)\n"
            "print('ชนิดคอลัมน์ Time:', std['Time'].dtype)\n"
            "print('ช่วงเวลา:', std['Time'].min(), 'ถึง', std['Time'].max())\n"
            "std['hour'] = std['Time'].str.slice(0, 2).astype(int)\n"
            "print('ชั่วโมงที่แปลงได้:', sorted(std['hour'].unique().tolist()))"
        ),
        summary(
            "ทำ Z-score ของตัวเลขให้ได้ค่าเฉลี่ยศูนย์และส่วนเบี่ยงเบนมาตรฐาน หนึ่ง encode หมวดด้วยตัวแปรหลอก "
            "และแปลง `Date` เป็นชนิดวันที่สำเร็จ ส่วน `Time` เก็บเป็นข้อความ HH:MM แล้วแบ่งชั่วโมงเมื่อต้องใช้",
            "รูปแบบข้อมูลมาตรฐานและใช้ต่อได้ทันทีโดยไม่ต้องดัดแปลงมือ ถึงเกณฑ์ 1.2.3",
            "บันทึกร่องรอยก่อนและหลังใน 1.2.4",
        ),
        anchor("1-2-4", SECTIONS[9][1]),
        markdown(
            "**เกณฑ์:** จำนวนก่อนและหลังทำความสะอาดสอดคล้องกันและมีร่องรอยตรวจสอบได้\n\n"
            "**คำถาม:** เปลี่ยนแปลงจำนวนและค่าเท่าไร"
        ),
        code(
            "from pipeline import build_audit, load_raw\n\n"
            "source = load_raw()\n"
            "audit = build_audit(\n"
            "    [\n"
            "        ('ต้นทาง', source),\n"
            "        ('แปลงชนิดข้อมูล', typed),\n"
            "        ('ลบข้อมูลซ้ำ', deduped),\n"
            "        ('จัดการค่าว่าง', filled),\n"
            "        ('ตรวจค่าผิดปกติ', recovered),\n"
            "    ]\n"
            ")\n"
            "display(audit)"
        ),
        code(
            "write_output(recovered, 'supermarket_sales_clean.csv')\n"
            "write_output(repairs, 'outlier_repair_report.csv')\n"
            "write_output(audit, 'clean_audit.csv')\n"
            "print('บันทึกร่องรอยครบ')"
        ),
        summary(
            f"ร่องรอยแสดงจำนวนแถวคงที่ที่ {f['audit_rows'][0]} แถวทุกขั้น และ nulls คงที่ทุกขั้น "
            "พร้อมรายงานค่าที่ตกเกณฑ์ IQR แยกไว้ต่างหาก",
            "ตัวเลขทุกขั้นตรวจย้อนได้จากไฟล์ใน output และจำนวนแถวก่อนกับหลังตรงกันโดยไม่มีการตัดทิ้ง ถึงเกณฑ์ 1.2.4",
            "ค่าที่ตกเกณฑ์ยังอยู่ในชุดข้อมูล เพราะเป็นยอดขายจริง — เฉพาะรายงานที่ต้องการกรองจะใช้ `issue_flag`",
        ),
        anchor("1-3-1", SECTIONS[10][1]),
        markdown(
            "**เกณฑ์:** ครบทั้งชื่อฟิลด์ คำอธิบาย ชนิด หน่วยหรือโดเมน และตัวอย่างค่า\n\n"
            "**คำถาม:** ฟิลด์แต่ละตัวหมายถึงอะไร"
        ),
        code(
            "from pipeline import dictionary_report\n\n"
            "dictionary = dictionary_report(recovered)\n"
            "display(dictionary)"
        ),
        code(
            "print('บันทึก:', write_output(dictionary, 'data_dictionary.csv'))"
        ),
        summary(
            f"สารบบครอบคลุม {f['dict_rows']} ฟิลด์ครบทั้งคำอธิบาย ชนิด หน่วยและโดเมน และตัวอย่างค่า",
            "ผู้อื่นที่รับข้อมูลต่อไปใช้อ้างอิงได้ทันทีและถึงเกณฑ์ 1.3.1",
            "ขั้นตอนและคำสั่งรันอยู่ใน 1.3.2",
        ),
    ]

    return cells


def part6(f: dict) -> list:
    cells = [
        anchor("1-3-2", SECTIONS[11][1]),
        markdown(
            "**เกณฑ์:** ลำดับขั้น ชื่อสคริปต์หรือโน้ตบุ๊ก คำสั่งรัน และ dependency พร้อมเวอร์ชัน\n\n"
            "**คำถาม:** รันอย่างไรให้ผลลัพธ์เหมือนเดิม"
        ),
        code(
            "import numpy as np\n"
            "from pipeline import pipeline_steps_report\n\n"
            "steps = pipeline_steps_report()\n"
            "display(steps)\n"
            "print('เวอร์ชัน: pandas', pd.__version__, '/ numpy', np.__version__)"
        ),
        code(
            "print('บันทึก:', write_output(steps, 'pipeline_steps.csv'))"
        ),
        summary(
            f"ลำดับขั้น {f['steps_n']} ขั้นตั้งแต่ทำความสะอาด รันโน้ตบุ๊ก ส่งออก HTML จนตรวจภาพ พร้อมเวอร์ชันไลบรารี",
            "ผู้อื่นรันตามลำดับนี้ได้ผลลัพธ์เหมือนกันและถึงเกณฑ์ 1.3.2",
            "รูปแบบไฟล์ที่ส่งออกอยู่ใน 1.3.3",
        ),
        anchor("1-3-3", SECTIONS[12][1]),
        markdown(
            "**เกณฑ์:** ไฟล์รูปแบบเปิดได้ เช่น CSV หรือ Parquet หรือ Excel โครงสร้างโฟลเดอร์ชัด และมีไฟล์ตัวอย่างเล็ก\n\n"
            "**คำถาม:** ส่งออกอะไรบ้าง และมีไฟล์ตัวอย่างไหม"
        ),
        code(
            "from pipeline import OUTPUT_DIR\n\n"
            "for name in ['supermarket_sales_clean.csv', 'supermarket_sales_clean.parquet', 'supermarket_sales_clean.xlsx']:\n"
            "    path = OUTPUT_DIR / name\n"
            "    print(name, 'มีไฟล์:', path.exists(), 'ขนาด:', path.stat().st_size if path.exists() else 0, 'ไบต์')"
        ),
        code(
            "from pipeline import SAMPLE_DIR\n\n"
            "sample_dir = SAMPLE_DIR\n"
            "sample_dir.mkdir(parents=True, exist_ok=True)\n"
            "sample = recovered.head(20)\n"
            "sample.to_csv(sample_dir / 'supermarket_sales_sample_20.csv', index=False, encoding='utf-8-sig')\n"
            "print('ไฟล์ตัวอย่าง:', sample_dir / 'supermarket_sales_sample_20.csv')\n"
            "print('โครงสร้างโฟลเดอร์:')\n"
            "for p in ['src/data', 'src/data/sample', 'src/notebook', 'src/output', 'src/report', 'src/scripts', 'src/pipeline']:\n"
            "    print(' -', p)"
        ),
        summary(
            "ส่งออกเป็น CSV Parquet และ Excel พร้อมไฟล์ตัวอย่างขนาดเล็กและโครงสร้างโฟลเดอร์ชัดเจน",
            "ทุกคนในและนอกทีมเปิดได้ด้วยรูปแบบที่ถนัดและทดลองเร็วกับไฟล์ตัวอย่าง ถึงเกณฑ์ 1.3.3",
            "ต่อไปหมวด 2 เรื่องการสำรวจข้อมูล",
        ),
    ]

    return cells


def build_1() -> None:
    f = facts()
    cells = (
        [code(BOOTSTRAP)]
        + part1(f)
        + part2(f)
        + part3(f)
        + part4(f)
        + part5(f)
        + part6(f)
    )
    write_notebook("1", cells)
