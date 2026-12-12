"""สร้าง payload JSON สำหรับแดชบอร์ดยอดขายซูเปอร์มาร์เก็ตจากข้อมูลที่ทำความสะอาดแล้ว"""

from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import json
import shutil

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent
LOCAL_SOURCE = WORKSPACE / "src" / "output" / "supermarket_sales_clean.csv"
WORKSPACE_SOURCE = WORKSPACE / "outputs" / "supermarket_sales_clean.csv"
SOURCE = LOCAL_SOURCE if LOCAL_SOURCE.exists() else WORKSPACE_SOURCE
META_SOURCE = WORKSPACE / "src" / "output" / "dataset_meta.csv"
OUTLIER_SOURCE = WORKSPACE / "src" / "output" / "outlier_summary.csv"
AUDIT_SOURCE = WORKSPACE / "src" / "output" / "clean_audit.csv"
OUT_DIR = ROOT / "public" / "data"

REQUIRED_COLUMNS = {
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
    "issue_flag",
    "issue_count",
}

BRANCH_ORDER = ["A", "B", "C"]
BRANCH_LABELS_TH = {"A": "สาขา A", "B": "สาขา B", "C": "สาขา C"}

CITY_ORDER = ["Yangon", "Mandalay", "Naypyitaw"]
CITY_LABELS_TH = {
    "Yangon": "ย่างกุ้ง",
    "Mandalay": "มัณฑะเลย์",
    "Naypyitaw": "เนปยีดอ",
}

CUSTOMER_TYPE_ORDER = ["Member", "Normal"]
CUSTOMER_TYPE_LABELS_TH = {"Member": "สมาชิก", "Normal": "ทั่วไป"}

GENDER_ORDER = ["Female", "Male"]
GENDER_LABELS_TH = {"Female": "หญิง", "Male": "ชาย"}

PRODUCT_LINE_ORDER = [
    "Food and beverages",
    "Sports and travel",
    "Electronic accessories",
    "Fashion accessories",
    "Home and lifestyle",
    "Health and beauty",
]
PRODUCT_LINE_LABELS_TH = {
    "Food and beverages": "อาหารและเครื่องดื่ม",
    "Sports and travel": "กีฬาและการท่องเที่ยว",
    "Electronic accessories": "อุปกรณ์อิเล็กทรอนิกส์",
    "Fashion accessories": "แฟชั่นและเครื่องประดับ",
    "Home and lifestyle": "บ้านและไลฟ์สไตล์",
    "Health and beauty": "สุขภาพและความงาม",
}

PAYMENT_ORDER = ["Cash", "Credit card", "Ewallet"]
PAYMENT_LABELS_TH = {
    "Cash": "เงินสด",
    "Credit card": "บัตรเครดิต",
    "Ewallet": "อีวอลเล็ต",
}

CATEGORY_ORDER = {
    "Branch": BRANCH_ORDER,
    "City": CITY_ORDER,
    "Customer type": CUSTOMER_TYPE_ORDER,
    "Gender": GENDER_ORDER,
    "Product line": PRODUCT_LINE_ORDER,
    "Payment": PAYMENT_ORDER,
}

CATEGORY_LABELS = {
    "Branch": BRANCH_LABELS_TH,
    "City": CITY_LABELS_TH,
    "Customer type": CUSTOMER_TYPE_LABELS_TH,
    "Gender": GENDER_LABELS_TH,
    "Product line": PRODUCT_LINE_LABELS_TH,
    "Payment": PAYMENT_LABELS_TH,
}

# คอลัมน์เงินที่คำนวณจากสูตรเดียวกัน จึงได้ r เท่ากับหนึ่งโดยโครงสร้าง
CORRELATION_COLUMNS = [
    "Unit price",
    "Quantity",
    "Tax 5%",
    "Total",
    "cogs",
    "gross income",
    "Rating",
]
CORRELATION_LABELS = [
    "ราคาต่อหน่วย",
    "จำนวนชิ้น",
    "ภาษี 5%",
    "ยอดรวม",
    "ต้นทุนสินค้า",
    "กำไรขั้นต้น",
    "คะแนนความพึงพอใจ",
]

MONEY_UNIT = "หน่วยเงินตามต้นทาง"


def round2(value: float) -> float:
    return round(float(value), 2)


def group_summary(frame: pd.DataFrame, column: str, labels: dict[str, str]) -> list[dict]:
    grouped = (
        frame.groupby(column, observed=True)["Total"]
        .agg(["sum", "mean", "count"])
        .reset_index()
        .sort_values("sum", ascending=False, kind="stable")
    )
    total = float(grouped["sum"].sum())
    order = CATEGORY_ORDER.get(column, [])
    rows = [
        {
            "name": labels.get(str(row[column]), str(row[column])),
            "key": str(row[column]),
            "sum": round2(row["sum"]),
            "mean": round2(row["mean"]),
            "count": int(row["count"]),
            "share": round2(float(row["sum"] / total * 100)) if total else 0.0,
        }
        for _, row in grouped.iterrows()
    ]
    rows.sort(key=lambda item: (-item["sum"], order.index(item["key"]) if item["key"] in order else 99))
    return rows


def sales_distribution(series: pd.Series, bins: int = 14) -> dict:
    values = series.dropna().to_numpy(dtype=float)
    counts, edges = np.histogram(values, bins=bins)
    q1, median, q3 = (float(np.quantile(values, q)) for q in (0.25, 0.50, 0.75))
    total = len(values)
    return {
        "count": total,
        "q1": round2(q1),
        "median": round2(median),
        "q3": round2(q3),
        "iqr": round2(q3 - q1),
        "bins": [
            {
                "label": f"{round2(edges[i])} ถึง {round2(edges[i + 1])}",
                "x0": round2(edges[i]),
                "x1": round2(edges[i + 1]),
                "count": int(counts[i]),
                "pct": round2(counts[i] / total * 100),
            }
            for i in range(len(counts))
        ],
    }


def compute_box_stat(series: pd.Series) -> dict:
    arr = np.sort(series.dropna().to_numpy(dtype=float))
    q1 = float(np.quantile(arr, 0.25))
    median = float(np.quantile(arr, 0.50))
    q3 = float(np.quantile(arr, 0.75))
    iqr = q3 - q1
    fence_low = q1 - 1.5 * iqr
    fence_high = q3 + 1.5 * iqr
    in_fence = arr[(arr >= fence_low) & (arr <= fence_high)]
    return {
        "count": len(arr),
        "min": round2(arr[0]),
        "q1": round2(q1),
        "median": round2(median),
        "q3": round2(q3),
        "max": round2(arr[-1]),
        "whiskerLow": round2(float(in_fence[0]) if len(in_fence) else float(arr[0])),
        "whiskerHigh": round2(float(in_fence[-1]) if len(in_fence) else float(arr[-1])),
        "outlierCount": int(((arr < fence_low) | (arr > fence_high)).sum()),
        "mean": round2(float(arr.mean())),
    }


def box_by_group(
    frame: pd.DataFrame,
    value_column: str,
    group_column: str,
    order: list[str],
    labels: dict[str, str],
    label: str,
    unit: str,
) -> dict:
    groups = []
    for name in order:
        subset = frame.loc[frame[group_column] == name, value_column]
        if subset.empty:
            continue
        groups.append({"group": labels.get(name, name), **compute_box_stat(subset)})
    return {"variable": value_column.lower().replace(" ", "-"), "label": label, "unit": unit, "groups": groups}


def hourly_profile(frame: pd.DataFrame) -> list[dict]:
    hours = frame["Time"].str.slice(0, 2).astype(int)
    grouped = frame.groupby(hours, observed=True)["Total"].agg(["sum", "count"])
    total = float(grouped["sum"].sum())
    return [
        {
            "hour": int(hour),
            "label": f"{int(hour):02d}:00",
            "sum": round2(row["sum"]),
            "count": int(row["count"]),
            "share": round2(float(row["sum"] / total * 100)) if total else 0.0,
        }
        for hour, row in grouped.iterrows()
    ]


def format_fixed_rows(raw: pd.DataFrame) -> int:
    changed = pd.Series(False, index=raw.index)
    for column, allowed in CATEGORY_ORDER.items():
        if column not in raw.columns:
            continue
        changed |= raw[column].notna() & ~raw[column].isin(allowed)
    return int(changed.sum())


def quality_issues(
    duplicate_removed: int,
    flagged_rows: int,
    format_fixed: int,
    outlier_cells: int,
) -> list[dict]:
    return [
        {
            "label": "แถวที่คีย์ซ้ำหรือข้อมูลซ้ำทั้งแถว",
            "dimension": "ความซ้ำซ้อน",
            "rows": duplicate_removed,
        },
        {
            "label": "แถวที่มีค่าตัวเลขติดลบหรือเป็นศูนย์",
            "dimension": "ความถูกต้อง",
            "rows": flagged_rows,
        },
        {
            "label": "แถวที่ค่าหมวดไม่ตรงโดเมนมาตรฐาน",
            "dimension": "รูปแบบ",
            "rows": format_fixed,
        },
        {
            "label": "ช่องการเงินที่หลุดขอบ IQR ซึ่งเป็นยอดขายใหญ่จริง",
            "dimension": "ความปกติ",
            "rows": outlier_cells,
        },
    ]


def correlation(frame: pd.DataFrame) -> dict:
    matrix = frame[CORRELATION_COLUMNS].astype(float).corr()
    return {
        "fields": CORRELATION_LABELS,
        "values": [
            [None if pd.isna(value) else round(float(value), 3) for value in row]
            for row in matrix.to_numpy()
        ],
    }


def build_records_payload(frame: pd.DataFrame) -> dict:
    dictionaries = {
        "branch": BRANCH_ORDER,
        "city": CITY_ORDER,
        "customerType": CUSTOMER_TYPE_ORDER,
        "gender": GENDER_ORDER,
        "productLine": PRODUCT_LINE_ORDER,
        "payment": PAYMENT_ORDER,
    }
    index = {key: {value: i for i, value in enumerate(values)} for key, values in dictionaries.items()}

    positions = {
        key: frame[source].map(index[key]).astype(int).tolist()
        for key, source in (
            ("branch", "Branch"),
            ("city", "City"),
            ("customerType", "Customer type"),
            ("gender", "Gender"),
            ("productLine", "Product line"),
            ("payment", "Payment"),
        )
    }

    rows = []
    for position in range(len(frame)):
        rows.append(
            [
                str(frame["Invoice ID"].iloc[position]),
                positions["branch"][position],
                positions["city"][position],
                positions["customerType"][position],
                positions["gender"][position],
                positions["productLine"][position],
                float(frame["Unit price"].iloc[position]),
                int(frame["Quantity"].iloc[position]),
                float(frame["Tax 5%"].iloc[position]),
                float(frame["Total"].iloc[position]),
                str(frame["Date"].iloc[position]),
                str(frame["Time"].iloc[position]),
                positions["payment"][position],
                float(frame["cogs"].iloc[position]),
                round(float(frame["gross margin percentage"].iloc[position]), 9),
                float(frame["gross income"].iloc[position]),
                float(frame["Rating"].iloc[position]),
                int(bool(frame["issue_flag"].iloc[position])),
                int(frame["issue_count"].iloc[position]),
            ]
        )
    return {"dictionary": dictionaries, "rows": rows}


def read_meta() -> dict[str, str]:
    if not META_SOURCE.exists():
        return {}
    meta = pd.read_csv(META_SOURCE, encoding="utf-8-sig", dtype=str)
    return {str(row["key"]): str(row["value"]) for _, row in meta.iterrows()}


def meta_int(meta: dict[str, str], key: str, fallback: int) -> int:
    raw = meta.get(key)
    if raw is None or raw.strip() == "":
        return fallback
    return int(float(raw))


def read_outlier_summary() -> pd.DataFrame:
    if not OUTLIER_SOURCE.exists():
        return pd.DataFrame(columns=["column", "low_fence", "high_fence", "outliers", "outlier_pct"])
    return pd.read_csv(OUTLIER_SOURCE, encoding="utf-8-sig")


def outlier_total(summary: pd.DataFrame) -> int:
    if summary.empty or "outliers" not in summary.columns:
        return 0
    return int(summary["outliers"].sum())


def outlier_rows(frame: pd.DataFrame, summary: pd.DataFrame) -> int:
    """นับแถวที่มีอย่างน้อยหนึ่งช่องหลุดขอบ IQR ตามที่ pipeline รายงานไว้"""
    if summary.empty or "low_fence" not in summary.columns:
        return 0
    affected = pd.Series(False, index=frame.index)
    for _, row in summary.iterrows():
        column = str(row["column"])
        if column not in frame.columns:
            continue
        # ค่าคงที่ที่มี IQR = 0 จะได้ขอบ rounded แล้วกวาดทั้งคอลัมน์ — ข้ามเมื่อ summary ไม่นับ outlier
        if "outliers" in summary.columns and int(float(row["outliers"])) == 0:
            continue
        values = pd.to_numeric(frame[column], errors="coerce")
        affected |= (values < float(row["low_fence"])) | (values > float(row["high_fence"]))
    return int(affected.fillna(False).sum())


def read_audit() -> list[dict]:
    if not AUDIT_SOURCE.exists():
        return []
    audit = pd.read_csv(AUDIT_SOURCE, encoding="utf-8-sig")
    return [
        {
            "step": str(row["step"]),
            "rows": int(row["rows"]),
            "nulls": int(row["nulls"]),
            "addedNulls": int(row["added_nulls"]),
        }
        for _, row in audit.iterrows()
    ]


def rows_dropped_at(audit: list[dict], step_name: str) -> int:
    for position, step in enumerate(audit):
        if step["step"] == step_name and position > 0:
            return audit[position - 1]["rows"] - step["rows"]
    return 0


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"ไม่พบไฟล์ข้อมูลสะอาดที่ {SOURCE}")

    frame = (
        pd.read_csv(SOURCE, encoding="utf-8-sig", dtype={"Invoice ID": str, "Time": str})
        .sort_values(["Date", "Time", "Invoice ID"], kind="stable")
        .reset_index(drop=True)
    )
    missing_columns = sorted(REQUIRED_COLUMNS - set(frame.columns))
    if missing_columns:
        raise SystemExit(f"คอลัมน์ในไฟล์ข้อมูลไม่ครบ ขาด {', '.join(missing_columns)}")

    meta = read_meta()
    audit = read_audit()
    outlier_summary = read_outlier_summary()

    row_count = len(frame)
    raw_rows = meta_int(meta, "rows_raw", audit[0]["rows"] if audit else row_count)
    duplicate_removed = meta_int(meta, "duplicate_rows_removed", rows_dropped_at(audit, "ลบข้อมูลซ้ำ"))
    flagged_rows = int(frame["issue_flag"].astype(str).str.lower().eq("true").sum())
    outlier_cells = outlier_total(outlier_summary)
    format_fixed = format_fixed_rows(frame)

    hours = hourly_profile(frame)
    peak = max(hours, key=lambda row: row["sum"])
    member_share = float((frame["Customer type"] == "Member").mean() * 100)

    overview = {
        "kpis": {
            "rowCount": row_count,
            "rawRowCount": raw_rows,
            "duplicateRemoved": duplicate_removed,
            "totalSales": round2(frame["Total"].sum()),
            "avgSales": round2(frame["Total"].mean()),
            "medianSales": round2(frame["Total"].median()),
            "stdSales": round2(frame["Total"].std()),
            "p95Sales": round2(frame["Total"].quantile(0.95)),
            "totalQuantity": int(frame["Quantity"].sum()),
            "avgQuantity": round2(frame["Quantity"].mean()),
            "avgRating": round2(frame["Rating"].mean()),
            "medianRating": round2(frame["Rating"].median()),
            "productLineCount": int(frame["Product line"].nunique()),
            "branchCount": int(frame["Branch"].nunique()),
            "paymentCount": int(frame["Payment"].nunique()),
            "flaggedRows": flagged_rows,
            "outlierCells": outlier_cells,
            "outlierRows": outlier_rows(frame, outlier_summary),
            "dateFirst": str(frame["Date"].min()),
            "dateLast": str(frame["Date"].max()),
            "days": int(frame["Date"].nunique()),
            "months": int(pd.to_datetime(frame["Date"]).dt.to_period("M").nunique()),
            "peakHour": peak["hour"],
            "peakHourLabel": peak["label"],
            "peakHourTotal": peak["sum"],
            "peakHourShare": peak["share"],
            "memberShare": round2(member_share),
        },
        "productLine": group_summary(frame, "Product line", PRODUCT_LINE_LABELS_TH),
        "branch": group_summary(frame, "Branch", BRANCH_LABELS_TH),
        "payment": group_summary(frame, "Payment", PAYMENT_LABELS_TH),
        "salesDistribution": sales_distribution(frame["Total"]),
        "boxByProductLine": box_by_group(
            frame,
            "Total",
            "Product line",
            PRODUCT_LINE_ORDER,
            PRODUCT_LINE_LABELS_TH,
            "ยอดขายต่อใบเสร็จตามหมวดสินค้า",
            MONEY_UNIT,
        ),
        "boxRatingByProductLine": box_by_group(
            frame,
            "Rating",
            "Product line",
            PRODUCT_LINE_ORDER,
            PRODUCT_LINE_LABELS_TH,
            "คะแนนความพึงพอใจตามหมวดสินค้า",
            "คะแนน",
        ),
        "hourly": hours,
        "qualityIssues": quality_issues(duplicate_removed, flagged_rows, format_fixed, outlier_cells),
        "correlation": correlation(frame),
    }

    records_payload = build_records_payload(frame)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    overview_path = OUT_DIR / "overview.json"
    records_path = OUT_DIR / "records.json"
    meta_path = OUT_DIR / "meta.json"
    csv_path = OUT_DIR / SOURCE.name

    overview_path.write_text(json.dumps(overview, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    records_path.write_text(
        json.dumps(records_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    shutil.copyfile(SOURCE, csv_path)

    meta_payload = {
        "source": SOURCE.name,
        "rowCount": row_count,
        "csvBytes": csv_path.stat().st_size,
        "bytes": {
            "overview": overview_path.stat().st_size,
            "records": records_path.stat().st_size,
        },
    }
    meta_path.write_text(json.dumps(meta_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(
        f"[prepare-data] {row_count:,} rows -> "
        f"overview {overview_path.stat().st_size / 1024:.1f} KB, "
        f"records {records_path.stat().st_size / (1024 * 1024):.2f} MB, "
        f"csv {csv_path.stat().st_size / (1024 * 1024):.2f} MB"
    )


if __name__ == "__main__":
    main()
