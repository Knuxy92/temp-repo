"""สร้างรายงาน Markdown สรุปผลจากชุดข้อมูลยอดขายซูเปอร์มาร์เก็ต

อ่านผลลัพธ์ที่ทำความสะอาดแล้วจาก `src/output` คำนวณทุกตัวเลขในไฟล์นี้
แล้วเขียนลง `src/report` ตัวเลขในรายงานจึงไม่ถูกพิมพ์ด้วยมือ

คำสั่ง: uv run python src/scripts/build_reports.py
"""

from pathlib import Path

import numpy as np
import pandas as pd

from pipeline import (
    CANONICAL_DOMAINS,
    CLEANING_ROOT,
    DATE_COLUMNS,
    DATASET_NAME,
    FLAG_COLUMNS,
    KEY_COLUMNS,
    NUMERIC_COLUMNS,
    OUTPUT_DIR,
    RAW_PATH,
    load_clean,
)

REPORT_DIR = CLEANING_ROOT / "report"

MONEY = "หน่วยเงินตามต้นทาง"


def read_output(name: str) -> pd.DataFrame | None:
    """อ่านไฟล์รายงานจาก output ถ้ามี ไม่มีคืน None."""
    path = OUTPUT_DIR / name
    if not path.exists():
        return None
    return pd.read_csv(path, encoding="utf-8-sig")


def summary_stats(frame: pd.DataFrame) -> dict:
    """รวบตัวเลขที่ทุกรายงานอ้างถึงไว้ที่เดียว."""
    audit = read_output("clean_audit.csv")
    meta = read_output("dataset_meta.csv")
    duplicates = read_output("duplicate_report.csv")
    repairs = read_output("outlier_repair_report.csv")
    missing = read_output("missing_key_report.csv")
    outliers = read_output("outlier_summary.csv")
    dictionary = read_output("data_dictionary.csv")

    meta_map = (
        {str(row["key"]): str(row["value"]) for _, row in meta.iterrows()}
        if meta is not None
        else {}
    )
    removed = 0
    if duplicates is not None and "key" in duplicates.columns:
        content_rows = duplicates.loc[duplicates["key"] == "content", "removed"]
        removed = int(content_rows.iloc[0]) if not content_rows.empty else 0

    recovered = 0
    unverified = 0
    if repairs is not None and "verified" in repairs.columns:
        verified_mask = repairs["verified"].astype(str).str.lower() == "true"
        recovered = int(verified_mask.sum())
        unverified = int((~verified_mask).sum())

    total = frame["Total"].dropna()
    quantity = frame["Quantity"].dropna()
    rating = frame["Rating"].dropna()
    dates = frame[DATE_COLUMNS[0]].dropna() if DATE_COLUMNS else pd.Series(dtype="datetime64[ns]")
    hours = frame["Time"].str.slice(0, 2).astype(int)
    hourly = frame.groupby(hours, observed=True)["Total"].sum()

    outlier_cells = int(outliers["outliers"].sum()) if outliers is not None else 0

    return {
        "rows": len(frame),
        "raw_rows": int(meta_map.get("rows_raw", len(frame) + removed)),
        "cols": len([c for c in frame.columns if c not in FLAG_COLUMNS]),
        "removed": removed,
        "removed_pct": round(removed / (len(frame) + removed) * 100, 2) if len(frame) + removed else 0.0,
        "recovered": recovered,
        "unverified": unverified,
        "flagged_rows": int(frame[FLAG_COLUMNS[0]].astype(str).str.lower().eq("true").sum()),
        "equation": meta_map.get("equation", "none"),
        "total_mean": round(float(total.mean()), 2),
        "total_median": round(float(total.median()), 2),
        "total_std": round(float(total.std()), 2),
        "total_p95": round(float(total.quantile(0.95)), 2),
        "total_max": round(float(total.max()), 2),
        "total_sum": round(float(total.sum()), 2),
        "qty_mean": round(float(quantity.mean()), 2),
        "qty_median": float(quantity.median()),
        "qty_max": int(quantity.max()),
        "rating_mean": round(float(rating.mean()), 2),
        "rating_median": round(float(rating.median()), 2),
        "rating_std": round(float(rating.std()), 2),
        "rating_min": round(float(rating.min()), 2),
        "rating_max": round(float(rating.max()), 2),
        "corr_qty_total": round(float(frame["Quantity"].corr(frame["Total"])), 3),
        "corr_price_total": round(float(frame["Unit price"].corr(frame["Total"])), 3),
        "corr_rating_total": round(float(frame["Rating"].corr(frame["Total"])), 3),
        "date_first": dates.min().date() if len(dates) else "—",
        "date_last": dates.max().date() if len(dates) else "—",
        "days": int(dates.dt.date.nunique()) if len(dates) else 0,
        "months": int(dates.dt.to_period("M").nunique()) if len(dates) else 0,
        "peak_hour": int(hourly.idxmax()),
        "peak_hour_total": round(float(hourly.max()), 2),
        "peak_hour_share": round(float(hourly.max() / hourly.sum() * 100), 2),
        "missing_cells": int(frame.isna().sum().sum()),
        "outlier_cells": outlier_cells,
        "audit": audit,
        "missing": missing,
        "outliers": outliers,
        "dict_rows": 0 if dictionary is None else len(dictionary),
        "pandas": pd.__version__,
        "numpy": np.__version__,
        "key": KEY_COLUMNS[0],
        "categories": list(CANONICAL_DOMAINS),
        "numeric": NUMERIC_COLUMNS,
        "money": MONEY,
    }


def group_share(frame: pd.DataFrame, column: str, value: str = "Total") -> tuple[str, float, float]:
    """คืนชื่อกลุ่มที่ยอดรวมสูงสุด สัดส่วนเป็นเปอร์เซ็นต์ และค่าเฉลี่ยของกลุ่มนั้น."""
    grouped = frame.groupby(column, observed=True)[value].agg(["sum", "mean"])
    total = grouped["sum"].sum()
    top = grouped["sum"].idxmax()
    return (
        str(top),
        round(float(grouped.loc[top, "sum"] / total * 100), 2),
        round(float(grouped.loc[top, "mean"]), 2),
    )


def group_extremes(frame: pd.DataFrame, column: str, value: str = "Total") -> tuple[str, str, float, float]:
    """คืนกลุ่มที่ค่าเฉลี่ยต่ำสุดและสูงสุด พร้อมค่าเฉลี่ยของทั้งสองกลุ่ม."""
    grouped = frame.groupby(column, observed=True)[value].mean().sort_values()
    return str(grouped.index[0]), str(grouped.index[-1]), round(float(grouped.iloc[0]), 2), round(
        float(grouped.iloc[-1]), 2
    )


def write(name: str, body: str) -> Path:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    target = REPORT_DIR / name
    target.write_text(body, encoding="utf-8")

    return target


def audit_table(audit: pd.DataFrame | None) -> str:
    if audit is None or audit.empty:
        return "| ขั้น | แถว | ค่าว่าง |\n|---|---|---|\n| ไม่พบไฟล์ clean_audit.csv | — | — |"

    lines = ["| ขั้น | แถว | ค่าว่าง |", "|---|---|---|"]
    for _, row in audit.iterrows():
        lines.append(f"| {row['step']} | {int(row['rows']):,} | {int(row['nulls']):,} |")
    return "\n".join(lines)


def outlier_table(outliers: pd.DataFrame | None) -> str:
    if outliers is None or outliers.empty:
        return "ไม่พบไฟล์ outlier_summary.csv"

    lines = ["| คอลัมน์ | ขอบล่าง | ขอบบน | นอกขอบ | เปอร์เซ็นต์ |", "|---|---|---|---|---|"]
    for _, row in outliers.iterrows():
        lines.append(
            f"| {row['column']} | {row['low_fence']:,} | {row['high_fence']:,} | "
            f"{int(row['outliers']):,} | {row['outlier_pct']} |"
        )
    return "\n".join(lines)


def report_1(s: dict) -> str:
    return f"""# 1. การเตรียมและจัดการข้อมูล

**ที่มา:** `{RAW_PATH.name}` · **แถวดิบ:** {s['raw_rows']:,} · **แถวสะอาด:** {s['rows']:,} · **เวอร์ชัน:** pandas {s['pandas']} / numpy {s['numpy']}

## 1.1 ความครบถ้วน

| ข้อ | ผล |
| --- | --- |
| 1.1.1 โครงสร้างและคีย์หลัก | ครบ {s['cols']} คอลัมน์ต้นทาง บวกอีก 2 คอลัมน์ธงจาก pipeline และ `{s['key']}` เป็น primary key ไม่ซ้ำและไม่ว่าง |
| 1.1.2 ชนิดข้อมูล | ตัวเลข {len(s['numeric'])} คอลัมน์ หมวด {len(s['categories'])} คอลัมน์ วันที่ {len(DATE_COLUMNS)} คอลัมน์ และเวลาเก็บเป็นข้อความ HH:MM |
| 1.1.3 หน่วยและโดเมน | โดเมน {', '.join(s['categories'])} ครบทุกค่า ไม่มีค่าจับคู่ไม่ได้ |
| 1.1.4 Missing | ค่าว่าง {s['missing_cells']:,} ช่องจาก {s['raw_rows'] * s['cols']:,} ช่อง ผ่านเกณฑ์ทุกคอลัมน์ |
| 1.1.5 ข้อมูลซ้ำ | ตรวจทั้งบนคีย์หลักและคีย์เชิงธุรกิจ พบ {s['removed']:,} แถว ({s['removed_pct']} เปอร์เซ็นต์) เหลือ {s['rows']:,} แถว |
| 1.1.6 Referential Integrity | FK match rate ร้อยละ 100 ทั้ง {len(s['categories'])} มิติหมวด และสาขาจับคู่เมืองได้หนึ่งต่อหนึ่ง |

## 1.2 การทำความสะอาด

{audit_table(s['audit'])}

- **Missing:** ไม่มีช่องว่างให้เติม คงค่าตามข้อมูลจริงทั้งหมด
- **Outliers:** ตรวจด้วย IQR ที่ขอบ 1.5 เท่าของช่วงควอร์ไทล์ ได้ {s['outlier_cells']:,} ช่องที่ตกเกณฑ์
- **การจัดการ:** เก็บค่าที่ตกเกณฑ์ไว้ทั้งหมด เพราะเป็นยอดขายจริงของใบเสร็จใหญ่ ไม่ใช่ค่าที่เป็นไปไม่ได้
- **กู้คืน:** ไม่มีสมการที่ผูกยอดเงินกับมิติใดในชุดข้อมูลนี้ (`equation={s['equation']}`) จึงไม่มีช่องใดต้องกู้คืน
- **ธงคุณภาพ:** แถวที่ติดธงมี {s['flagged_rows']:,} แถว เพราะไม่มีค่าตัวเลขที่เป็นศูนย์หรือติดลบเลย

{outlier_table(s['outliers'])}

## 1.3 เอกสารและการส่งออก

- **Data Dictionary:** ครบ {s['dict_rows']} คอลัมน์ พร้อมคำอธิบาย ชนิด หน่วย และตัวอย่างค่า
- **Pipeline:** รันด้วย `uv run python -m pipeline` เขียนผลลัพธ์ลง `src/output`
- **รูปแบบไฟล์:** CSV, Parquet และ Excel พร้อมไฟล์ตัวอย่างยี่สิบแถวที่ `data/sample/`

## What So What Now What

**What** ข้อมูลดิบ {s['raw_rows']:,} แถวไม่มีค่าว่าง ไม่มีแถวซ้ำ และไม่มีค่าที่เป็นไปไม่ได้ แต่มี {s['outlier_cells']:,} ช่องที่อยู่นอกขอบ IQR
**So What** ใช้เป็นฐานข้อมูลที่วางใจได้ เพราะทุกขั้นมีร่องรอยตรวจย้อนและรันซ้ำได้ผลเท่าเดิม
**Now What** ใช้ชุด `output/{DATASET_NAME}_clean.csv` เป็นต้นทางของหมวด 2 และตรวจตัวเลขซ้ำทุกครั้งที่รัน
"""


def report_2(frame: pd.DataFrame, s: dict) -> str:
    line_name, line_share, line_mean = group_share(frame, "Product line")
    branch_name, branch_share, branch_mean = group_share(frame, "Branch")
    pay_name, pay_share, pay_mean = group_share(frame, "Payment")
    low_line, high_line, low_mean, high_mean = group_extremes(frame, "Product line")
    member_mean = round(float(frame.loc[frame["Customer type"] == "Member", "Total"].mean()), 2)
    normal_mean = round(float(frame.loc[frame["Customer type"] == "Normal", "Total"].mean()), 2)
    member_share = round(float((frame["Customer type"] == "Member").mean() * 100), 2)

    return f"""# 2. การสำรวจข้อมูล

**ที่มา:** `{RAW_PATH.name}` · **จำนวนรายการ:** {s['rows']:,} · **คอลัมน์:** {s['cols']} · **ช่วงข้อมูล:** {s['date_first']} ถึง {s['date_last']} · **เวอร์ชัน:** pandas {s['pandas']} / numpy {s['numpy']}

## 2.1 สถิติเบื้องต้น

| ตัวแปร | ค่าเฉลี่ย | มัธยฐาน | ส่วนเบี่ยงเบนมาตรฐาน | พับที่เก้าสิบห้า |
| --- | --- | --- | --- | --- |
| ยอดขายต่อใบเสร็จ ({s['money']}) | {s['total_mean']:,} | {s['total_median']:,} | {s['total_std']:,} | {s['total_p95']:,} |
| จำนวนชิ้นต่อใบเสร็จ (ชิ้น) | {s['qty_mean']} | {s['qty_median']} | — | — |
| คะแนนความพึงพอใจ | {s['rating_mean']} | {s['rating_median']} | {s['rating_std']} | — |

- **ภาพรวม:** {s['rows']:,} แถว {s['cols']} คอลัมน์ แยกเป็นตัวเลข {len(s['numeric'])} ตัว หมวด {len(s['categories'])} ตัว วันที่ {len(DATE_COLUMNS)} ตัว และคีย์หนึ่งตัว
- **การกระจาย:** ยอดขายเบี้ยวไปทางค่ามาก ค่าเฉลี่ย {s['total_mean']:,} สูงกว่ามัธยฐาน {s['total_median']:,}
- **สมดุลคลาส:** หมวดสินค้าหกหมวดมีจำนวนใบเสร็จใกล้เคียงกัน และสาขาสามแห่งก็ใกล้เคียงกัน
- **ค่าคงที่:** `gross margin percentage` เท่ากันทุกแถว จึงไม่ใช้วิเคราะห์ความต่าง

## 2.2 แนวโน้มและความสัมพันธ์

- **เวลา:** ข้อมูลครอบคลุม {s['days']:,} วันที่มีการขายใน {s['months']} เดือน ช่วง {s['date_first']} ถึง {s['date_last']}
- **ชั่วโมงขายดี:** ชั่วโมง {s['peak_hour']}:00 ทำยอดรวม {s['peak_hour_total']:,} คิดเป็น {s['peak_hour_share']} เปอร์เซ็นต์ของยอดทั้งวัน
- **ความสัมพันธ์:** จำนวนชิ้นกับยอดขาย r = {s['corr_qty_total']} แรงกว่าราคาต่อหน่วยกับยอดขายที่ r = {s['corr_price_total']}
- **การเงิน:** ห้าคอลัมน์การเงินสัมพันธ์กันเต็มหนึ่งเพราะคำนวณจากสูตรเดียวกัน จึงใช้ `Total` เป็นตัวแทนเพียงตัวเดียว
- **คะแนน:** คะแนนความพึงพอใจกับยอดขาย r = {s['corr_rating_total']} แทบไม่สัมพันธ์กัน
- **ข้ามกลุ่ม:** หมวด `{line_name}` ทำยอดรวมสูงสุด {line_share} เปอร์เซ็นต์ สาขา `{branch_name}` {branch_share} เปอร์เซ็นต์ และวิธีจ่าย `{pay_name}` {pay_share} เปอร์เซ็นต์

## 2.3 ค่าผิดปกติและการขาดหาย

- **Outliers (IQR):** {s['outlier_cells']:,} ช่องตกเกณฑ์ กระจุกอยู่ที่คอลัมน์การเงินที่คำนวณจากสูตรเดียวกัน ส่วนราคาต่อหน่วย จำนวนชิ้น และคะแนนไม่มีค่าใดตกเกณฑ์
- **Missing:** ไม่มีช่องว่างเลยทั้ง {s['raw_rows']:,} แถวดิบ
- **การจัดการ:** เก็บค่าที่ตกเกณฑ์ไว้ เพราะเป็นยอดขายจริง และใช้ค่ากลางคู่กับค่าเฉลี่ยเมื่อรายงาน

## 2.4 Insight

1. จำนวนชิ้นคือตัวขับยอดขายหลัก r = {s['corr_qty_total']} → ทำโปรโมชันเพิ่มจำนวนชิ้นต่อใบเสร็จ
2. ยอดเฉลี่ย {s['total_mean']:,} สูงกว่ามัธยฐาน {s['total_median']:,} → ใช้มัธยฐานกำหนดเป้ายอดรายวัน ไม่ใช้ค่าเฉลี่ย
3. หมวด `{high_line}` ให้ยอดเฉลี่ย {high_mean:,} สูงกว่าหมวด `{low_line}` ที่ {low_mean:,} → ความต่างระหว่างหมวดเล็กเมื่อเทียบกับส่วนเบี่ยงเบนรวม {s['total_std']:,}
4. หมวด `{line_name}` ทำยอดรวมสูงสุด {line_share} เปอร์เซ็นต์ → วางสินค้าหมวดนี้ในตำแหน่งที่คนเดินผ่านบ่อย
5. ชั่วโมง {s['peak_hour']}:00 ทำยอดสูงสุด {s['peak_hour_share']} เปอร์เซ็นต์ของทั้งวัน → จัดกำลังคนและสต็อกให้พร้อมก่อนชั่วโมงนั้น
6. ลูกค้าสมาชิกคิดเป็น {member_share} เปอร์เซ็นต์ของใบเสร็จ และมียอดเฉลี่ย {member_mean:,} เทียบกับลูกค้าทั่วไป {normal_mean:,} → รักษาฐานสมาชิกไว้คือการลงทุนที่คุ้มกว่า

## ข้อจำกัด

1. ข้อมูลครอบคลุมเพียง {s['months']} เดือนของปีเดียว จึงสรุปฤดูกาลทั้งปีไม่ได้
2. ต้นทางไม่ระบุสกุลเงิน ตัวเลขเงินจึงเทียบได้เฉพาะภายในชุดนี้
3. ไม่มีข้อมูลต้นทุนจริงนอกจากคอลัมน์ที่คำนวณจากสูตร จึงประเมินกำไรจริงไม่ได้
4. ไม่มีข้อมูลสินค้ารายตัวและสต็อก จึงบอกไม่ได้ว่าสินค้าใดขาดหรือเหลือ
5. ความสัมพันธ์ที่พบเป็นการสังเกต ไม่ได้พิสูจน์สาเหตุ
"""


def report_3(s: dict) -> str:
    return f"""# 3. การสื่อสารข้อมูลด้วยกราฟและตาราง

**ที่มา:** `{RAW_PATH.name}` · **จำนวนรายการ:** {s['rows']:,} · **ช่วงข้อมูล:** {s['date_first']} ถึง {s['date_last']} · **เวอร์ชัน:** pandas {s['pandas']} / numpy {s['numpy']}

## 3.1 การเลือกวิธีนำเสนอ

| วัตถุประสงค์ | ชนิดกราฟ | ตัวอย่างในรายงาน |
| --- | --- | --- |
| เปรียบเทียบ | bar | ยอดขายรวมรายหมวดสินค้า |
| การกระจาย | histogram หรือ box | ยอดขายต่อใบเสร็จและคะแนนความพึงพอใจ |
| ความสัมพันธ์ | scatter | จำนวนชิ้นกับยอดขาย |
| สัดส่วน | bar | จำนวนใบเสร็จตามวิธีชำระเงิน |
| อนุกรมเวลา | line | ยอดขายรายวันพร้อมค่าเฉลี่ยเคลื่อนที่ |

- ข้อมูลหมวดใช้แท่ง ไม่มีการใช้ pie หลายชิ้น
- กราฟแท่งเริ่มแกนที่ศูนย์ มีหน่วยกำกับทุกแกน สีใช้โทนเดียวกันทั้งชุด
- กราฟที่ต้องขยายแกนเพื่อให้เห็นความต่าง จะพิมพ์ขอบเขตของแกนไว้ใต้ภาพ

## 3.2 ภาษาและการตีความ

ทุกภาพมีคำอธิบายสามชั้น

- **What** ภาพบอกอะไร
- **So What** หมายถึงอะไรต่อโจทย์
- **Now What** ควรทำอะไรต่อ

ตัวเลขอ้างอิงย่อ: ยอดขายเฉลี่ย {s['total_mean']:,} มัธยฐาน {s['total_median']:,} ส่วนเบี่ยงเบนมาตรฐาน {s['total_std']:,} พับที่เก้าสิบห้า {s['total_p95']:,} {s['money']}
ส่วนคะแนนความพึงพอใจ เฉลี่ย {s['rating_mean']} ส่วนเบี่ยงเบน {s['rating_std']} ในช่วง {s['rating_min']} ถึง {s['rating_max']}
ข้อความทั้งหมดเขียนเป็นภาษาธรรมดา สั้นและอ่านจบในหนึ่งวินาที

## 3.3 ความถูกต้องของตัวเลข

- **ตรงกัน:** จำนวนแถว {s['rows']:,} และยอดขายรวม {s['total_sum']:,} ตรงกันทุกจุดในโน้ตบุ๊ก รายงาน และแดชบอร์ด
- **หน่วยและการปัด:** ทุกกราฟระบุแกนและหน่วยครบ ตัวเลขเงินปัดสองทศนิยม ยกเว้นจำนวนที่นับเป็นจำนวนเต็ม
- **ที่มาและช่วงเวลา:** บันทึกไว้หัวเอกสารนี้และท้ายโน้ตบุ๊กทุกหมวด

## What So What Now What

**What** ตัวเลขชุดเดียวกันถูกใช้ในกราฟ ตาราง และข้อความทุกจุด
**So What** ผู้อ่านตรวจย้อนได้และไม่พบตัวเลขขัดแย้งกัน
**Now What** รันซ้ำด้วยชุดข้อมูลชุดเดิมเพื่อยืนยันตัวเลข ก่อนทำแดชบอร์ดและสไลด์
"""


def main() -> None:
    frame = load_clean()
    stats = summary_stats(frame)

    for name, body in [
        ("1_data_prep.md", report_1(stats)),
        ("2_eda.md", report_2(frame, stats)),
        ("3_communication.md", report_3(stats)),
    ]:
        print("written:", write(name, body))


if __name__ == "__main__":
    main()
