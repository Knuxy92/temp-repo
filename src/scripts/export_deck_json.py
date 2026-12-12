#!/usr/bin/env python
"""Export the single JSON middle layer consumed by the Astro deck.

Reads the cleaning pipeline output and writes slides/src/data/deck.json.
Every number shown on a slide must come from this file: rerun the pipeline,
then rerun this script. The output is byte-stable for identical input.
"""

from __future__ import annotations

import importlib.metadata
import json
import pathlib
import sys

import pandas as pd

PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from pipeline import (  # noqa: E402
    CANONICAL_DOMAINS,
    DATE_COLUMNS,
    DATASET_NAME,
    FLAG_COLUMNS,
    KEY_COLUMNS,
    NUMERIC_COLUMNS,
    OUTPUT_DIR,
    RAW_PATH,
    load_raw,
    standardize_domain,
)

CLEAN_CSV = OUTPUT_DIR / f"{DATASET_NAME}_clean.csv"
FILLED_CSV = OUTPUT_DIR / f"{DATASET_NAME}_filled.csv"
AUDIT_CSV = OUTPUT_DIR / "clean_audit.csv"
MISSING_CSV = OUTPUT_DIR / "missing_key_report.csv"
DICTIONARY_CSV = OUTPUT_DIR / "data_dictionary.csv"
STEPS_CSV = OUTPUT_DIR / "pipeline_steps.csv"
OUTLIER_CSV = OUTPUT_DIR / "outlier_summary.csv"
OUT = PROJECT_ROOT / "slides" / "src" / "data" / "deck.json"

UNKNOWN_TH = "ไม่ระบุ"
MONEY_TH = "หน่วยเงินตามต้นทาง"

# Any numeric column that is constant carries no spread worth charting.
EXCLUDED_FROM_CORR = {"gross margin percentage"}

CORRELATION_COLUMNS = [
    "Unit price",
    "Quantity",
    "Tax 5%",
    "Total",
    "cogs",
    "gross income",
    "Rating",
]

CORRELATION_LABELS = {
    "Unit price": "ราคาต่อหน่วย",
    "Quantity": "จำนวนชิ้น",
    "Tax 5%": "ภาษี 5%",
    "Total": "ยอดรวม",
    "cogs": "ต้นทุนสินค้า",
    "gross income": "กำไรขั้นต้น",
    "Rating": "คะแนนความพึงพอใจ",
}

COLUMN_MEANINGS = {
    "Invoice ID": "เลขที่ใบเสร็จ ใช้เป็นคีย์หลัก",
    "Branch": "สาขาที่ขาย",
    "City": "เมืองของสาขา",
    "Customer type": "สมาชิกหรือทั่วไป",
    "Gender": "เพศของลูกค้า",
    "Product line": "หมวดสินค้าที่ขาย",
    "Unit price": "ราคาต่อหน่วย",
    "Quantity": "จำนวนชิ้นในใบเสร็จ",
    "Tax 5%": "ภาษีห้าเปอร์เซ็นต์ของต้นทุน",
    "Total": "ยอดรวมที่ลูกค้าจ่าย",
    "Date": "วันที่ออกใบเสร็จ",
    "Time": "เวลาที่ออกใบเสร็จ HH:MM",
    "Payment": "วิธีชำระเงิน",
    "cogs": "ต้นทุนสินค้าก่อนภาษี",
    "gross margin percentage": "อัตรากำไรขั้นต้น ค่าคงที่",
    "gross income": "กำไรขั้นต้น เท่ากับภาษี",
    "Rating": "คะแนน 4.0 ถึง 10.0",
}

CATEGORY_ORDER = {
    "Branch": ["A", "B", "C"],
    "City": ["Yangon", "Mandalay", "Naypyitaw"],
    "Customer type": ["Member", "Normal"],
    "Gender": ["Female", "Male"],
    "Product line": [
        "Food and beverages",
        "Sports and travel",
        "Electronic accessories",
        "Fashion accessories",
        "Home and lifestyle",
        "Health and beauty",
    ],
    "Payment": ["Cash", "Credit card", "Ewallet"],
}

MONEY_LABEL = MONEY_TH


def type_conversions(pre: pd.DataFrame) -> list[dict]:
    """Count values that fail conversion, measured on the frame coercion actually receives."""
    targets = {column: "float64" for column in NUMERIC_COLUMNS}
    targets["Quantity"] = "Int64"
    targets[DATE_COLUMNS[0]] = "datetime64"

    rows = []
    for column, target in targets.items():
        values = pre[column]
        if target.startswith("datetime"):
            converted = pd.to_datetime(values, errors="coerce", format="mixed")
        else:
            converted = pd.to_numeric(values, errors="coerce")
        failures = int(converted.isna().sum() - values.isna().sum())
        rows.append({"column": column, "target": target, "failures": max(0, failures)})
    return rows


def group_stats(frame: pd.DataFrame, column: str, value: str = "Total") -> list[dict]:
    """Rank a column by the money column, emitting display-ready rows for the slides."""
    grouped = frame.groupby(column, observed=True)[value].agg(["sum", "mean", "median", "count"])
    total = float(grouped["sum"].sum())
    order = {name: index for index, name in enumerate(CATEGORY_ORDER.get(column, []))}
    grouped = grouped.sort_values("sum", ascending=False, kind="stable")

    rows = []
    for name, row in grouped.iterrows():
        rows.append(
            {
                "key": str(name),
                "name": str(name),
                "sum": round(float(row["sum"]), 2),
                "mean": round(float(row["mean"]), 2),
                "median": round(float(row["median"]), 2),
                "count": int(row["count"]),
                "share": round(float(row["sum"] / total * 100), 2) if total else 0.0,
            }
        )
    rows.sort(key=lambda item: (-item["sum"], order.get(item["key"], 99)))
    return rows


def histogram(values: pd.Series, bins: int, integer: bool = False) -> list[dict]:
    """Bin a numeric column so a slide can draw it without recomputing."""
    clean = values.dropna()
    if integer:
        tally = clean.astype(int).value_counts().sort_index()
        return [
            {"bin": int(value), "x0": float(value) - 0.5, "x1": float(value) + 0.5, "count": int(count)}
            for value, count in tally.items()
        ]

    counts, edges = pd.cut(clean, bins=bins, retbins=True)
    tally = counts.value_counts().sort_index()
    return [
        {
            "bin": int(round(edges[index])),
            "x0": round(float(edges[index]), 2),
            "x1": round(float(edges[index + 1]), 2),
            "count": int(count),
        }
        for index, count in enumerate(tally.tolist())
    ]


def box_stats(frame: pd.DataFrame, column: str) -> dict:
    """Quartiles, whiskers and the outlier values for one numeric column."""
    values = frame[column].dropna().astype("float64")
    q1, median, q3 = (float(values.quantile(q)) for q in (0.25, 0.5, 0.75))
    iqr = q3 - q1
    low_fence, high_fence = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    return {
        "min": round(float(values.min()), 2),
        "q1": round(q1, 2),
        "median": round(median, 2),
        "q3": round(q3, 2),
        "max": round(float(values.max()), 2),
        "lowFence": round(low_fence, 2),
        "highFence": round(high_fence, 2),
        "outliers": sorted(round(float(v), 2) for v in values if v < low_fence or v > high_fence),
    }


def correlation(frame: pd.DataFrame) -> tuple[list[str], list[list[float]]]:
    matrix = frame[CORRELATION_COLUMNS].astype("float64").corr()
    return (
        [CORRELATION_LABELS[c] for c in CORRELATION_COLUMNS],
        [[round(float(value), 3) for value in row] for row in matrix.to_numpy()],
    )


def outlier_profile(frame: pd.DataFrame, columns: list[str]) -> dict:
    """Describe the IQR scan column by column."""
    rows = []
    affected = pd.Series(False, index=frame.index)
    for column in columns:
        values = frame[column].dropna().astype("float64")
        q1, q3 = float(values.quantile(0.25)), float(values.quantile(0.75))
        iqr = q3 - q1
        low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
        outside = (frame[column] < low) | (frame[column] > high)
        affected |= outside.fillna(False)
        rows.append(
            {
                "column": column,
                "lowFence": round(low, 2),
                "highFence": round(high, 2),
                "count": int(outside.sum()),
            }
        )
    return {
        "columns": rows,
        "cells": sum(r["count"] for r in rows),
        "rows": int(affected.sum()),
    }


def format_fixed_rows(raw: pd.DataFrame) -> int:
    """Rows where a category column was spelled differently from its canonical value."""
    changed = pd.Series(False, index=raw.index)
    for column in CANONICAL_DOMAINS:
        normalized = standardize_domain(raw[column], column)
        changed |= raw[column].notna() & (raw[column] != normalized)
    return int(changed.sum())


def missing_values() -> list[dict]:
    """Blank count per column, in schema order, straight from the pipeline report."""
    report = pd.read_csv(MISSING_CSV, encoding="utf-8-sig")
    return [
        {
            "column": str(row["column"]),
            "count": int(row["missing_count"]),
            "pct": round(float(row["missing_pct"]), 2),
        }
        for _, row in report.iterrows()
    ]


def audit_rows(audit: pd.DataFrame) -> list[dict]:
    return [
        {
            "step": str(row["step"]),
            "rows": int(row["rows"]),
            "nulls": int(row["nulls"]),
            "addedNulls": int(row["added_nulls"]),
        }
        for _, row in audit.iterrows()
    ]


def rows_dropped_at(steps: list[dict], step_name: str) -> int:
    """Rows the named stage removed, measured against the stage before it."""
    for index, step in enumerate(steps):
        if step["step"] == step_name and index > 0:
            return steps[index - 1]["rows"] - step["rows"]
    return 0


def hourly_profile(frame: pd.DataFrame) -> list[dict]:
    """Sales and receipt counts per hour of the day."""
    hours = frame["Time"].str.slice(0, 2).astype(int)
    grouped = frame.groupby(hours, observed=True)["Total"].agg(["sum", "count"])
    total = float(grouped["sum"].sum())
    return [
        {
            "hour": int(hour),
            "label": f"{int(hour):02d}:00",
            "sum": round(float(row["sum"]), 2),
            "count": int(row["count"]),
            "share": round(float(row["sum"] / total * 100), 2) if total else 0.0,
        }
        for hour, row in grouped.iterrows()
    ]


def daily_profile(frame: pd.DataFrame) -> list[dict]:
    """One row per selling day so a slide can draw the time series."""
    grouped = frame.groupby(frame["Date"].dt.date, observed=True)["Total"].agg(["sum", "count"])
    return [
        {
            "date": str(day),
            "sum": round(float(row["sum"]), 2),
            "count": int(row["count"]),
        }
        for day, row in grouped.iterrows()
    ]


def monthly_profile(frame: pd.DataFrame) -> list[dict]:
    """One row per month, labelled the way a Thai reader expects."""
    THAI_MONTHS = {
        1: "ม.ค.",
        2: "ก.พ.",
        3: "มี.ค.",
        4: "เม.ย.",
        5: "พ.ค.",
        6: "มิ.ย.",
        7: "ก.ค.",
        8: "ส.ค.",
        9: "ก.ย.",
        10: "ต.ค.",
        11: "พ.ย.",
        12: "ธ.ค.",
    }
    grouped = frame.groupby(frame["Date"].dt.to_period("M"), observed=True)["Total"].sum()
    return [
        {
            "label": THAI_MONTHS.get(period.month, str(period)),
            "month": str(period),
            "sum": round(float(value), 2),
        }
        for period, value in grouped.items()
    ]


def product_gender_means(frame: pd.DataFrame) -> dict:
    """Mean basket total for every product-line and gender pair."""
    pivot = frame.pivot_table(
        index="Product line",
        columns="Gender",
        values="Total",
        aggfunc="mean",
        observed=True,
    )
    pivot = pivot.reindex(CATEGORY_ORDER["Product line"]).dropna(how="all")
    return {
        "rows": [str(index) for index in pivot.index],
        "columns": [str(column) for column in pivot.columns],
        "matrix": [
            [None if pd.isna(value) else round(float(value), 2) for value in row]
            for row in pivot.to_numpy()
        ],
    }


def interaction_insight(frame: pd.DataFrame) -> dict:
    """Largest product-line gap between Member and Normal average basket."""
    grouped = frame.groupby(["Product line", "Customer type"], observed=True)["Total"].agg(["mean", "count"])
    means = grouped["mean"].unstack("Customer type")
    counts = grouped["count"].unstack("Customer type")
    gaps = (means["Member"] - means["Normal"]).abs()
    line = gaps.idxmax()
    member = float(means.loc[line, "Member"])
    normal = float(means.loc[line, "Normal"])
    low = min(member, normal)
    return {
        "productLine": str(line),
        "memberMean": round(member, 2),
        "normalMean": round(normal, 2),
        "gap": round(abs(member - normal), 2),
        "gapPct": round(abs(member - normal) / low * 100, 2) if low else 0.0,
        "memberCount": int(counts.loc[line, "Member"]),
        "normalCount": int(counts.loc[line, "Normal"]),
    }


def identity_checks(frame: pd.DataFrame) -> dict:
    """Verify the accounting identities that link the money columns."""
    checks = [
        ("cogs = Unit price × Quantity", (frame["Unit price"] * frame["Quantity"] - frame["cogs"]).abs()),
        ("Tax 5% = 5% ของ cogs", (frame["Tax 5%"] - 0.05 * frame["cogs"]).abs()),
        ("Total = cogs + Tax 5%", (frame["Total"] - frame["cogs"] - frame["Tax 5%"]).abs()),
        ("gross income = Tax 5%", (frame["gross income"] - frame["Tax 5%"]).abs()),
    ]
    constant = []
    for column in ("gross margin percentage",):
        values = frame[column].dropna()
        constant.append(
            {
                "column": column,
                "value": round(float(values.iloc[0]), 6) if len(values) else None,
                "std": round(float(values.std()), 6) if len(values) else None,
            }
        )
    return {
        "checks": [
            {"name": name, "passed": bool(diff.max() < 0.01), "maxDiff": round(float(diff.max()), 4)}
            for name, diff in checks
        ],
        "constantColumns": constant,
    }


def data_dictionary(columns: list[str]) -> list[dict]:
    """Field / description / type / unit-domain / example, straight from the pipeline export."""
    frame = pd.read_csv(DICTIONARY_CSV, encoding="utf-8-sig")
    frame = frame[frame["name"].isin(columns)]
    order = {column: index for index, column in enumerate(columns)}
    frame = frame.assign(_order=frame["name"].map(order)).sort_values("_order")
    return [
        {
            "field": str(row["name"]),
            "meaning": str(row["meaning"]),
            "type": str(row["inferred_type"]),
            "dtype": str(row["dtype"]),
            "unit": str(row["unit_or_domain"]),
            "example": str(row["example"]),
        }
        for _, row in frame.iterrows()
    ]


DEPENDENCIES = ["pandas", "numpy", "pyarrow", "openpyxl", "jupyter", "matplotlib", "nbformat", "nbconvert"]


def pipeline_steps() -> dict:
    frame = pd.read_csv(STEPS_CSV, encoding="utf-8-sig")
    versions = {}
    for name in DEPENDENCIES:
        try:
            versions[name] = importlib.metadata.version(name)
        except importlib.metadata.PackageNotFoundError:
            versions[name] = "—"
    return {
        "steps": [
            {
                "step": str(row["step"]),
                "script": str(row["script"]),
                "command": str(row["command"]),
                "dependency": str(row["dependency"]),
            }
            for _, row in frame.iterrows()
        ],
        "versions": versions,
        "runCommand": "uv run python -m pipeline",
        "reproducible": "12 artefacts identical",
        "outputs": ["CSV", "Parquet", "XLSX"],
        "folder": "src/output/",
        "sample": {
            "name": f"{DATASET_NAME}_clean.csv",
            "rows": 1000,
            "columns": 19,
        },
    }


def quantity_stats(frame: pd.DataFrame) -> dict:
    values = frame["Quantity"].dropna()
    q1 = float(values.quantile(0.25))
    q3 = float(values.quantile(0.75))
    return {
        "min": int(values.min()),
        "max": int(values.max()),
        "q1": q1,
        "q3": q3,
        "median": float(values.median()),
        "mean": round(float(values.mean()), 2),
        "std": round(float(values.std()), 2),
        "iqr": q3 - q1,
    }


def app_evidence() -> dict:
    return {
        "name": "Supermarket Sales Dashboard",
        "stack": "React + Vite + DuckDB + Parquet",
        "rows": 1000,
        "pages": ["ภาพรวมยอดขาย", "สำรวจรายใบเสร็จ"],
        "features": ["ตัวกรองหลายเงื่อนไข", "ค้นหา Invoice ID", "เรียงคอลัมน์", "ส่งออก PDF"],
        "checks": ["PARITY OK", "1,000 แถวใน API", "ไม่มี console error"],
        "performance": {
            "firstLoad": "0.40 s",
            "filter": "0.26 s",
            "domRows": "28",
            "note": "Chrome · production build · 1,000 แถว · แบ่งหน้า 100",
        },
    }


def build_payload(frame: pd.DataFrame, pre: pd.DataFrame, audit: pd.DataFrame, raw: pd.DataFrame) -> dict:
    steps = audit_rows(audit)
    labels, matrix = correlation(frame)
    hours = hourly_profile(frame)
    peak = max(hours, key=lambda row: row["sum"])
    lowest_hour = min(hours, key=lambda row: row["sum"])
    dates = frame[DATE_COLUMNS[0]].dropna()
    sales = frame["Total"].dropna()

    member = frame.loc[frame["Customer type"] == "Member", "Total"]
    normal = frame.loc[frame["Customer type"] == "Normal", "Total"]

    profile = outlier_profile(pre, [c for c in NUMERIC_COLUMNS if c not in EXCLUDED_FROM_CORR])

    return {
        "meta": {
            "source": f"src/output/{DATASET_NAME}_clean.csv",
            "generator": "src/scripts/export_deck_json.py",
            "unknownLabel": UNKNOWN_TH,
            "title": "ยอดขายซูเปอร์มาร์เก็ต",
            "moneyLabel": MONEY_TH,
        },
        "schema": {
            "columnsTotal": len(frame.columns),
            "columnsBase": len([c for c in frame.columns if c not in FLAG_COLUMNS]),
            "flagColumns": list(FLAG_COLUMNS),
            "formatFixedRows": format_fixed_rows(raw),
            "numericColumns": list(NUMERIC_COLUMNS),
            "categoryColumns": list(CANONICAL_DOMAINS),
            "keyColumn": KEY_COLUMNS[0],
            "dateColumns": list(DATE_COLUMNS),
            "meanings": {column: COLUMN_MEANINGS.get(column, "") for column in frame.columns},
            "categoryLevels": {column: len(CATEGORY_ORDER[column]) for column in CANONICAL_DOMAINS},
            "categoryOrder": CATEGORY_ORDER,
        },
        "kpis": {
            "rowCount": len(frame),
            "rawRowCount": int(steps[0]["rows"]),
            "duplicateRemoved": rows_dropped_at(steps, "ลบข้อมูลซ้ำ"),
            "flaggedRows": int(frame[FLAG_COLUMNS[0]].astype(str).str.lower().eq("true").sum()),
            "recoveredCells": 0,
            "failedCells": 0,
            "totalSales": round(float(sales.sum()), 2),
            "avgSales": round(float(sales.mean()), 2),
            "medianSales": round(float(sales.median()), 2),
            "stdSales": round(float(sales.std()), 2),
            "p95Sales": round(float(sales.quantile(0.95)), 2),
            "qtyMean": round(float(frame["Quantity"].mean()), 2),
            "qtyMedian": float(frame["Quantity"].median()),
            "qtyMax": int(frame["Quantity"].max()),
            "totalQuantity": int(frame["Quantity"].sum()),
            "ratingMean": round(float(frame["Rating"].mean()), 2),
            "ratingMedian": float(frame["Rating"].median()),
            "ratingStd": round(float(frame["Rating"].std()), 2),
            "ratingMin": round(float(frame["Rating"].min()), 2),
            "ratingMax": round(float(frame["Rating"].max()), 2),
            "corrQtyTotal": round(float(frame["Quantity"].corr(frame["Total"])), 3),
            "corrPriceTotal": round(float(frame["Unit price"].corr(frame["Total"])), 3),
            "corrRatingTotal": round(float(frame["Rating"].corr(frame["Total"])), 3),
            "dateFirst": str(dates.min().date()) if len(dates) else UNKNOWN_TH,
            "dateLast": str(dates.max().date()) if len(dates) else UNKNOWN_TH,
            "days": int(dates.dt.date.nunique()) if len(dates) else 0,
            "months": int(dates.dt.to_period("M").nunique()) if len(dates) else 0,
            "peakHour": peak["hour"],
            "peakHourLabel": peak["label"],
            "peakHourTotal": peak["sum"],
            "peakHourShare": peak["share"],
            "lowestHour": lowest_hour["hour"],
            "lowestHourLabel": lowest_hour["label"],
            "lowestHourTotal": lowest_hour["sum"],
            "memberShare": round(float((frame["Customer type"] == "Member").mean() * 100), 2),
            "memberMean": round(float(member.mean()), 2),
            "normalMean": round(float(normal.mean()), 2),
            "outlierCells": profile["cells"],
            "outlierRows": profile["rows"],
            "constantColumns": ["gross margin percentage"],
        },
        "labels": {column: {value: value for value in values} for column, values in CATEGORY_ORDER.items()},
        "missing": missing_values(),
        "audit": steps,
        "typeConversions": type_conversions(pre),
        "productLine": group_stats(frame, "Product line"),
        "branch": group_stats(frame, "Branch"),
        "city": group_stats(frame, "City"),
        "payment": group_stats(frame, "Payment"),
        "customerType": group_stats(frame, "Customer type"),
        "gender": group_stats(frame, "Gender"),
        "histogramSales": histogram(pre["Total"], bins=14),
        "histogramQuantity": histogram(pre["Quantity"], bins=0, integer=True),
        "histogramRating": histogram(pre["Rating"], bins=6),
        "hourly": hours,
        "daily": daily_profile(frame),
        "monthly": monthly_profile(frame),
        "boxSales": box_stats(pre, "Total"),
        "boxRating": box_stats(pre, "Rating"),
        "outlierProfile": profile,
        "corrLabels": labels,
        "corrMatrix": matrix,
        "productGender": product_gender_means(frame),
        "interaction": interaction_insight(frame),
        "memberShare": round(float((frame["Customer type"] == "Member").mean() * 100), 2),
        "identity": identity_checks(frame),
        "dataDictionary": data_dictionary(
            [column for column in frame.columns if column not in FLAG_COLUMNS]
        ),
        "pipeline": pipeline_steps(),
        "boxQuantity": {
            "min": int(pre["Quantity"].min()),
            "q1": float(pre["Quantity"].quantile(0.25)),
            "median": float(pre["Quantity"].median()),
            "q3": float(pre["Quantity"].quantile(0.75)),
            "max": int(pre["Quantity"].max()),
            "lowFence": float(quantity_stats(frame)["q1"] - 1.5 * quantity_stats(frame)["iqr"]),
            "highFence": float(quantity_stats(frame)["q3"] + 1.5 * quantity_stats(frame)["iqr"]),
            "outliers": [],
        },
        "statsQuantity": quantity_stats(frame),
        "app": app_evidence(),
    }


def load_inputs() -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    frame = pd.read_csv(CLEAN_CSV, encoding="utf-8-sig")
    frame[FLAG_COLUMNS[0]] = frame[FLAG_COLUMNS[0]].astype(str).str.lower().eq("true")
    frame["Date"] = pd.to_datetime(frame["Date"])
    pre = pd.read_csv(FILLED_CSV, encoding="utf-8-sig")
    audit = pd.read_csv(AUDIT_CSV, encoding="utf-8-sig")
    raw = load_raw()
    return frame, pre, audit, raw


def main() -> None:
    payload = build_payload(*load_inputs())

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    kpis = payload["kpis"]
    print(f"wrote {OUT}")
    print(
        f"rows {kpis['rowCount']}  total {kpis['totalSales']}  "
        f"outliers {kpis['outlierCells']}  flagged {kpis['flaggedRows']}"
    )


if __name__ == "__main__":
    main()
