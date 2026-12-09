"""Cleaning pipeline for one configured dataset — one file, one readable chain.

Every transform takes a frame, clones it, and returns the clone, so the stages
compose as a straight line and no caller has to worry about shared state:

    raw = load_raw()
    typed = coerce_types(repair_dates(raw))
    deduped = drop_duplicate_keys(typed)
    filled = fill_missing_values(deduped)
    clean = recover_outliers(filled)

Run the whole thing with:

    uv run python -m pipeline

Artefacts land in `src/output/`. Running twice on the same input produces
byte-identical files; `verify_reproducible()` proves it.
"""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

import pandas as pd

from toolkit import build_dictionary, iqr_bounds as _toolkit_iqr_bounds
from toolkit import iqr_mask as _toolkit_iqr_mask
from toolkit import to_datetime_safe, to_numeric_safe

from .config import (
    BUSINESS_KEY_COLUMNS,
    CANONICAL_DOMAINS,
    CATEGORY_COLUMNS,
    CLEANING_ROOT,
    COLUMN_NOTES,
    COLUMN_UNITS,
    DATASET_NAME,
    DATE_COLUMNS,
    DOMAIN_FIXES,
    EQUATION_COLUMNS,
    FEATURE_MISSING_LIMIT,
    FLAG_COLUMNS,
    INTEGER_COLUMNS,
    IQR_MULTIPLIER,
    KEY_COLUMNS,
    KEY_MISSING_LIMIT,
    NUMERIC_COLUMNS,
    OUTPUT_DIR,
    POSITIVE_COLUMNS,
    RAW_PATH,
    RECOVERABLE_COLUMNS,
    SAMPLE_DIR,
    SCHEMA_COLUMNS,
    TOTAL_TOLERANCE,
)


# --------------------------------------------------------------------------
# Loading and writing
# --------------------------------------------------------------------------


def load_raw() -> pd.DataFrame:
    """Read the source CSV with every column as text, so nothing is coerced silently.

    A leading unnamed column is the row number the source file shipped with, so it
    takes the declared key name and every later stage can refer to it by name.
    """
    frame = pd.read_csv(
        RAW_PATH, encoding="utf-8-sig", dtype=str, keep_default_na=False, na_values=[""]
    )
    first = frame.columns[0]
    if str(first).startswith("Unnamed:") and KEY_COLUMNS[0] not in frame.columns:
        frame = frame.rename(columns={first: KEY_COLUMNS[0]})
    return frame


def load_analysis() -> pd.DataFrame:
    """Read the deduplicated stage with types applied and categories normalized."""
    frame = pd.read_csv(
        OUTPUT_DIR / f"{DATASET_NAME}_dedup.csv",
        encoding="utf-8-sig",
        dtype=str,
        keep_default_na=False,
        na_values=[""],
    )
    return coerce_types(standardize_categories(repair_dates(frame)))


def load_clean() -> pd.DataFrame:
    """Read the finished frame, falling back to the dedup stage before it exists."""
    path = OUTPUT_DIR / f"{DATASET_NAME}_clean.csv"
    if not path.exists():
        return load_analysis()
    return coerce_types(
        pd.read_csv(path, encoding="utf-8-sig", dtype=str, keep_default_na=False, na_values=[""])
    )


def write_output(frame: pd.DataFrame, name: str) -> Path:
    """Write a frame to the output directory and return its path."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUTPUT_DIR / name
    frame.to_csv(path, index=False, encoding="utf-8-sig")
    return path


def _dataset_path(suffix: str) -> Path:
    """Name an artefact after the dataset so one output folder can hold several."""
    return OUTPUT_DIR / f"{DATASET_NAME}_{suffix}.csv"


# --------------------------------------------------------------------------
# Transform stages — each clones, mutates the clone, returns it
# --------------------------------------------------------------------------


def repair_dates(frame: pd.DataFrame) -> pd.DataFrame:
    """Fix dates that name a real year and month but an impossible day, by clamping.

    `2025-02-30` names February 2025, so it becomes `2025-02-28`. Values that name
    no real month (`31/13/2025`) or carry no date at all (`not_a_date`) stay as
    they are; `coerce_types` turns them into missing. A dataset with no date
    column passes through untouched.
    """
    repaired = frame.copy()
    for column in DATE_COLUMNS:
        repaired[column] = repaired[column].map(_clamp_date)
    return repaired


DATE_SHAPES = (
    (re.compile(r"^(\d{4})-(\d{1,2})-(\d{1,2})$"), "ymd"),
    (re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$"), "dmy"),
    (re.compile(r"^(\d{1,2})-(\d{1,2})-(\d{4})$"), "dmy"),
    (re.compile(r"^(\d{4})/(\d{1,2})/(\d{1,2})$"), "ymd"),
)


def _clamp_date(value: object) -> object:
    """Return the month-end date when the day overflows a valid year and month."""
    if pd.isna(value):
        return value

    text = str(value).strip()
    for shape, order in DATE_SHAPES:
        match = shape.match(text)
        if not match:
            continue

        first, second, third = (int(part) for part in match.groups())
        year, month, day = (first, second, third) if order == "ymd" else (third, second, first)

        if not 1 <= month <= 12:
            return value
        month_end = _month_end(year, month)
        if day < 1 or day > month_end:
            return pd.Timestamp(year=year, month=month, day=month_end).strftime("%Y-%m-%d")
        return text

    return value


def _month_end(year: int, month: int) -> int:
    """Number of days in the given month."""
    if month == 12:
        return 31
    return (pd.Timestamp(year=year, month=month + 1, day=1) - pd.Timedelta(days=1)).day


def standardize_categories(frame: pd.DataFrame) -> pd.DataFrame:
    """Map spelling variants of each category column onto its canonical values."""
    standardized = frame.copy()
    for column in CANONICAL_DOMAINS:
        standardized[column] = standardize_domain(standardized[column], column)
    return standardized


def coerce_types(frame: pd.DataFrame) -> pd.DataFrame:
    """Apply the declared dtypes, turning unparseable values into missing."""
    typed = frame.copy()
    for column in DATE_COLUMNS:
        typed[column] = to_datetime_safe(typed[column])[0]
    for column in NUMERIC_COLUMNS:
        target = "Int64" if column in INTEGER_COLUMNS else "float64"
        typed[column] = to_numeric_safe(typed[column])[0].astype(target)
    for column in INTEGER_COLUMNS:
        if column in typed.columns and column not in NUMERIC_COLUMNS:
            typed[column] = to_numeric_safe(typed[column])[0].astype("Int64")
    for column in CANONICAL_DOMAINS:
        typed[column] = typed[column].astype("category")
    return typed


def drop_duplicate_keys(frame: pd.DataFrame, keys: list[str] | None = None) -> pd.DataFrame:
    """Keep the first row per key and drop the rest."""
    return frame.drop_duplicates(subset=keys or KEY_COLUMNS, keep="first").reset_index(drop=True)


def fill_missing_values(frame: pd.DataFrame) -> pd.DataFrame:
    """Fill category gaps with Unknown and numeric gaps with the median.

    Rows with impossible values are kept: the remaining columns still carry
    valid values. When flag columns are configured, they mark those rows so a
    later view can filter on them instead of recomputing the check.
    """
    filled = frame.copy()
    for column in CATEGORY_COLUMNS:
        filled[column] = filled[column].cat.add_categories(["Unknown"]).fillna("Unknown")

    for column in NUMERIC_COLUMNS:
        median = filled[column].median()
        if column in INTEGER_COLUMNS:
            filled[column] = filled[column].fillna(median).astype("Int64")
        else:
            filled[column] = filled[column].fillna(median)

    if FLAG_COLUMNS:
        impossible = filled[POSITIVE_COLUMNS].le(0)
        filled[FLAG_COLUMNS[0]] = impossible.any(axis=1)
        filled[FLAG_COLUMNS[1]] = impossible.sum(axis=1).astype("Int64")
    return filled.reset_index(drop=True)


def volume_density(frame: pd.DataFrame) -> float:
    """Median recorded value per unit volume, measured from the rows that have a volume."""
    dimensions = frame[EQUATION_COLUMNS["dimension"]].astype("float64")
    volume = dimensions.prod(axis=1)
    ratio = frame[EQUATION_COLUMNS["carat"]].astype("float64") / volume.where(volume > 0)
    return float(ratio.median())


def recover_outliers(frame: pd.DataFrame) -> pd.DataFrame:
    """Replace impossible dimensions with values solved from the recorded target value.

    Only repairs that reproduce the recorded target value are kept, so every changed
    cell is checkable against evidence already in the row. The flag columns are
    recomputed here so they describe what is still wrong after recovery, not
    what was wrong before it. A dataset with no equation skips the repair pass.
    """
    if not EQUATION_COLUMNS:
        return _refresh_flags(frame)

    repaired = frame.copy()
    mask = outlier_mask(frame)
    density = volume_density(frame)
    targets = frame.index[frame[RECOVERABLE_COLUMNS].le(0).any(axis=1)]

    for index in targets:
        row = frame.loc[index]
        candidate = row.copy()

        for column in RECOVERABLE_COLUMNS:
            if not mask.at[index, column]:
                continue
            solved = solve_for_column(frame.loc[[index]], column, density).iloc[0]
            if pd.notna(solved):
                candidate[column] = solved

        if _equation_holds(candidate, density):
            for column in RECOVERABLE_COLUMNS:
                if mask.at[index, column]:
                    repaired.at[index, column] = candidate[column]

    return _refresh_flags(repaired)


def _refresh_flags(frame: pd.DataFrame) -> pd.DataFrame:
    """Recompute the flag columns against the values the frame now holds."""
    if not FLAG_COLUMNS:
        return frame.copy()

    refreshed = frame.copy()
    impossible = refreshed[POSITIVE_COLUMNS].le(0)
    refreshed[FLAG_COLUMNS[0]] = impossible.any(axis=1)
    refreshed[FLAG_COLUMNS[1]] = impossible.sum(axis=1).astype("Int64")
    return refreshed


def _equation_holds(candidate: pd.Series, density: float) -> bool:
    """Check a repaired row against the target value recorded for it."""
    implied = implied_target(candidate.to_frame().T, density).iloc[0]
    return abs(float(implied) - float(candidate[EQUATION_COLUMNS["carat"]])) <= TOTAL_TOLERANCE


# --------------------------------------------------------------------------
# Measurements — read-only, never mutate the frame they are given
# --------------------------------------------------------------------------


def normalize_key(value: str) -> str:
    """Collapse casing and surrounding whitespace so variants share one lookup key."""
    return " ".join(str(value).split()).lower()


def standardize_domain(series: pd.Series, column: str) -> pd.Series:
    """Map spelling variants of one category column onto its canonical values."""
    fixes = DOMAIN_FIXES[column]

    def resolve(value: object) -> object:
        if pd.isna(value):
            return value
        return fixes.get(normalize_key(value), str(value).strip())

    return series.map(resolve)


def domain_summary(frame: pd.DataFrame, columns: list[str] | None = None) -> pd.DataFrame:
    """Report, per category column, how many distinct spellings fall outside the domain."""
    rows = []
    for column in columns or list(CANONICAL_DOMAINS):
        canonical = set(CANONICAL_DOMAINS[column])
        distinct = frame[column].dropna().astype(str).unique().tolist()
        outside = sorted({value for value in distinct if value.strip() not in canonical})
        rows.append(
            {
                "column": column,
                "distinct": len(distinct),
                "canonical": len(canonical),
                "outside_domain": len(outside),
                "in_domain": not outside,
                "variants": outside,
            }
        )
    return pd.DataFrame(rows)


def missing_summary(frame: pd.DataFrame, columns: list[str] | None = None) -> pd.DataFrame:
    """Count missing values per column with the percentage of the frame they represent."""
    selected = columns or list(frame.columns)
    return pd.DataFrame(
        {
            "column": selected,
            "missing_count": [int(frame[column].isna().sum()) for column in selected],
            "missing_pct": [
                round(float(frame[column].isna().mean() * 100), 2) for column in selected
            ],
        }
    )


def duplicate_report(frame: pd.DataFrame, key_columns: list[str] | None = None) -> dict:
    """Describe duplicate keys on a frame, including the deduplicated result."""
    keys = key_columns or KEY_COLUMNS
    before = len(frame)
    duplicate_mask = frame.duplicated(subset=keys, keep=False)
    deduped = frame.drop_duplicates(subset=keys, keep="first").reset_index(drop=True)
    removed = before - len(deduped)

    conflicting = []
    for key, group in frame.loc[duplicate_mask].groupby(keys[0], observed=True):
        if group.drop(columns=keys).astype(str).drop_duplicates().shape[0] > 1:
            conflicting.append(key)

    return {
        "before": before,
        "after": len(deduped),
        "removed": removed,
        "removed_pct": round(removed / before * 100, 2) if before else 0.0,
        "duplicate_rows": int(duplicate_mask.sum()),
        "duplicate_keys": int(frame.loc[duplicate_mask, keys[0]].nunique()),
        "conflicting_keys": sorted(str(key) for key in conflicting),
        "deduped": deduped,
    }


def fk_match_report(fact: pd.DataFrame, dims: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Measure how many fact rows find a partner in each dimension table."""
    rows = []
    for name, dim in dims.items():
        column = name.removesuffix("_dim")
        allowed = set(dim[column].dropna().astype(str))
        present = fact[column].dropna().astype(str)
        matched = present.isin(allowed)
        rows.append(
            {
                "dimension": name,
                "column": column,
                "fact_rows": len(fact),
                "non_null": int(len(present)),
                "matched": int(matched.sum()),
                "match_pct": round(float(matched.mean() * 100), 2) if len(present) else 0.0,
            }
        )
    return pd.DataFrame(rows)


def type_conversion_report(frame: pd.DataFrame, targets: dict[str, str]) -> pd.DataFrame:
    """Count values that would fail conversion to each declared target type."""
    rows = []
    for column, target in targets.items():
        if column not in frame.columns:
            rows.append({"column": column, "target": target, "failures": 0, "note": "missing column"})
            continue

        values = frame[column]
        if target == "datetime":
            converted = pd.to_datetime(values, errors="coerce", format="mixed")
        else:
            converted = pd.to_numeric(values, errors="coerce")
        failures = int(converted.isna().sum() - values.isna().sum())
        rows.append({"column": column, "target": target, "failures": max(0, failures), "note": ""})
    return pd.DataFrame(rows)


def iqr_bounds(series: pd.Series, multiplier: float = IQR_MULTIPLIER) -> tuple[float, float]:
    """Return the lower and upper fence of the interquartile range."""
    return _toolkit_iqr_bounds(series, multiplier)


def outlier_mask(frame: pd.DataFrame, columns: list[str] | None = None) -> pd.DataFrame:
    """Boolean frame marking values outside their column's IQR fences."""
    mask = pd.DataFrame(index=frame.index)
    for column in columns or NUMERIC_COLUMNS:
        mask[column] = _toolkit_iqr_mask(frame[column], IQR_MULTIPLIER)
    return mask


def outlier_summary(frame: pd.DataFrame, columns: list[str] | None = None) -> pd.DataFrame:
    """Per-column count and share of values outside the IQR fences."""
    selected = columns or NUMERIC_COLUMNS
    mask = outlier_mask(frame, selected)
    rows = []
    for column in selected:
        low, high = iqr_bounds(frame[column])
        count = int(mask[column].sum())
        rows.append(
            {
                "column": column,
                "low_fence": round(float(low), 2),
                "high_fence": round(float(high), 2),
                "outliers": count,
                "outlier_pct": round(count / len(frame) * 100, 2) if len(frame) else 0.0,
            }
        )
    return pd.DataFrame(rows)


def implied_target(frame: pd.DataFrame, density: float) -> pd.Series:
    """Recompute the target value from the three dimensions and the measured density."""
    dimensions = frame[EQUATION_COLUMNS["dimension"]].astype("float64")
    return density * dimensions.prod(axis=1)


def target_mismatch_mask(frame: pd.DataFrame, density: float) -> pd.Series:
    """Rows whose recorded target disagrees with the volume implied by the dimensions."""
    return (implied_target(frame, density) - frame[EQUATION_COLUMNS["carat"]]).abs() > TOTAL_TOLERANCE


def solve_for_column(frame: pd.DataFrame, column: str, density: float) -> pd.Series:
    """Solve the volume equation for one dimension using the recorded target value."""
    if column not in EQUATION_COLUMNS["dimension"]:
        raise ValueError(f"column is not recoverable: {column}")

    recorded_target = frame[EQUATION_COLUMNS["carat"]].astype("float64")
    dimensions = frame[EQUATION_COLUMNS["dimension"]].astype("float64")
    others = [name for name in EQUATION_COLUMNS["dimension"] if name != column]
    denominator = density * dimensions[others].prod(axis=1)
    return (recorded_target / denominator).where(denominator != 0)


def repair_log(frame: pd.DataFrame) -> pd.DataFrame:
    """List every impossible cell with its raw value, recovered value, and verification."""
    if not EQUATION_COLUMNS:
        return pd.DataFrame(
            columns=[
                KEY_COLUMNS[0],
                "column",
                "raw_value",
                "recovered_value",
                "recorded_value",
                "verified",
            ]
        )

    density = volume_density(frame)
    mask = outlier_mask(frame)
    records = []

    for index in frame.index[frame[RECOVERABLE_COLUMNS].le(0).any(axis=1)]:
        row = frame.loc[index]
        for column in RECOVERABLE_COLUMNS:
            if not mask.at[index, column]:
                continue

            solved = solve_for_column(frame.loc[[index]], column, density).iloc[0]
            candidate = row.copy()
            candidate[column] = solved
            verified = abs(
                float(implied_target(candidate.to_frame().T, density).iloc[0])
                - float(row[EQUATION_COLUMNS["carat"]])
            ) <= TOTAL_TOLERANCE

            records.append(
                {
                    "diamond_id": row[KEY_COLUMNS[0]],
                    "column": column,
                    "raw_value": row[column],
                    "recovered_value": round(float(solved), 4) if pd.notna(solved) else None,
                    "recorded_target": row[EQUATION_COLUMNS["carat"]],
                    "verified": bool(verified),
                }
            )

    return pd.DataFrame(records)


def build_audit(stages: list[tuple[str, pd.DataFrame]]) -> pd.DataFrame:
    """Record row and missing counts after each pipeline stage.

    `added_nulls` shows how many missing cells this stage introduced, so a stage
    that increases the null count is visible instead of hidden in the total.
    """
    records = []
    previous_nulls = None
    for step, frame in stages:
        nulls = int(frame.isna().sum().sum())
        records.append(
            {
                "step": step,
                "rows": len(frame),
                "nulls": nulls,
                "added_nulls": 0 if previous_nulls is None else nulls - previous_nulls,
            }
        )
        previous_nulls = nulls
    return pd.DataFrame(records)


def dictionary_report(frame: pd.DataFrame) -> pd.DataFrame:
    """Data dictionary with the unit or domain of every column beside its type."""
    dictionary = build_dictionary(frame, COLUMN_NOTES)
    dictionary.insert(
        4, "unit_or_domain", [COLUMN_UNITS.get(column, "") for column in dictionary["name"]]
    )
    return dictionary[
        ["name", "meaning", "inferred_type", "dtype", "unit_or_domain", "example"]
    ]


def dataset_meta_report(
    raw: pd.DataFrame, clean: pd.DataFrame, removed: int, recovered: int
) -> pd.DataFrame:
    """One row per fact about the run, so the numbers are auditable in one place."""
    records = [
        {"key": "dataset", "value": DATASET_NAME},
        {"key": "source", "value": f"src/data/{DATASET_NAME}.csv"},
        {"key": "generator", "value": "src/pipeline/pipeline.py"},
        {"key": "rows_raw", "value": len(raw)},
        {"key": "rows_clean", "value": len(clean)},
        {"key": "columns", "value": len(SCHEMA_COLUMNS)},
        {"key": "key_column", "value": KEY_COLUMNS[0]},
        {"key": "duplicate_rows_removed", "value": removed},
        {"key": "missing_cells_raw", "value": int(raw.isna().sum().sum())},
        {"key": "recovered_cells", "value": recovered},
    ]
    if FLAG_COLUMNS:
        records.append({"key": "flagged_rows", "value": int(clean[FLAG_COLUMNS[0]].sum())})
        records.append({"key": "flagged_cells", "value": int(clean[FLAG_COLUMNS[1]].sum())})
    if EQUATION_COLUMNS:
        records.append({"key": "density", "value": round(volume_density(clean), 6)})
        records.append({"key": "equation_tolerance", "value": TOTAL_TOLERANCE})
    else:
        records.append({"key": "equation", "value": "none"})
    return pd.DataFrame(records)


def pipeline_steps_report() -> pd.DataFrame:
    """The ordered steps with the command that reruns each one."""
    return pd.DataFrame(
        [
            {
                "step": "ทำความสะอาด",
                "script": "src/pipeline/pipeline.py",
                "command": "uv run python -m pipeline",
                "dependency": "pandas, numpy, pyarrow, openpyxl",
            },
            {
                "step": "โน้ตบุ๊กความครบถ้วน",
                "script": "src/notebook/1_data_prep.ipynb",
                "command": "uv run jupyter nbconvert --to notebook --execute --inplace",
                "dependency": "jupyter, matplotlib",
            },
            {
                "step": "โน้ตบุ๊กสำรวจข้อมูล",
                "script": "src/notebook/2_eda.ipynb",
                "command": "uv run jupyter nbconvert --to notebook --execute --inplace",
                "dependency": "jupyter, matplotlib",
            },
            {
                "step": "โน้ตบุ๊กสื่อสารผล",
                "script": "src/notebook/3_communication.ipynb",
                "command": "uv run jupyter nbconvert --to notebook --execute --inplace",
                "dependency": "jupyter, matplotlib",
            },
            {
                "step": "ส่งออกโน้ตบุ๊กเป็น HTML",
                "script": "src/scripts/export_notebooks.py",
                "command": "uv run python src/scripts/export_notebooks.py",
                "dependency": "nbformat, nbconvert",
            },
            {
                "step": "ตรวจภาพในโนต์บุ้ก",
                "script": "src/scripts/check_notebook_images.py",
                "command": "uv run python src/scripts/check_notebook_images.py",
                "dependency": "nbformat",
            },
            {
                "step": "ส่งออก JSON สำหรับสไลด์",
                "script": "src/scripts/export_deck_json.py",
                "command": "uv run python src/scripts/export_deck_json.py",
                "dependency": "pandas",
            },
        ]
    )


def dimension_tables() -> dict[str, pd.DataFrame]:
    """One dimension table per category column, built from the canonical domain."""
    return {
        f"{column}_dim": pd.DataFrame({column: CANONICAL_DOMAINS[column]})
        for column in CANONICAL_DOMAINS
    }


# --------------------------------------------------------------------------
# Plot setup
# --------------------------------------------------------------------------


def plot_setup() -> None:
    """Apply fixed matplotlib defaults so chart output is reproducible byte for byte."""
    import matplotlib
    import sys

    # Under a Jupyter/ipykernel the inline backend captures figures into cell
    # outputs; forcing Agg there would drop every chart. Only fall back to Agg
    # for plain scripts (e.g. `python -m pipeline`).
    if "ipykernel" not in sys.modules:
        matplotlib.use("Agg")
    import warnings

    warnings.filterwarnings("ignore", message="FigureCanvasAgg is non-interactive.*")
    import matplotlib.pyplot as plt

    plt.rcParams.update(
        {
            "figure.dpi": 120,
            "savefig.dpi": 120,
            "figure.facecolor": "white",
            "axes.facecolor": "white",
            "font.family": "sans-serif",
            "font.sans-serif": ["Tahoma", "Leelawadee UI", "DejaVu Sans"],
            "axes.unicode_minus": False,
            "font.size": 11,
            "axes.titlesize": 13,
            "axes.labelsize": 11,
            "axes.edgecolor": "#D5DAE2",
            "axes.labelcolor": "#14171F",
            "axes.titlecolor": "#14171F",
            "axes.grid": True,
            "axes.axisbelow": True,
            "axes.prop_cycle": matplotlib.cycler(color=["#2F5BFF", "#F08A00", "#0E9F8E", "#7B3FF2", "#E5484D"]),
            "grid.color": "#D5DAE2",
            "grid.alpha": 0.3,
            "xtick.color": "#6B7280",
            "ytick.color": "#6B7280",
            "legend.frameon": False,
            "figure.autolayout": True,
        }
    )


# --------------------------------------------------------------------------
# Orchestration
# --------------------------------------------------------------------------


def run() -> dict[str, Path]:
    """Walk the stages in order and write every artefact."""
    raw = load_raw()
    dated = repair_dates(raw)
    standardized = standardize_categories(dated)
    typed = coerce_types(standardized)

    key_duplicate = duplicate_report(typed, KEY_COLUMNS)
    content_duplicate = duplicate_report(typed, BUSINESS_KEY_COLUMNS)
    deduped = drop_duplicate_keys(typed, BUSINESS_KEY_COLUMNS)
    filled = fill_missing_values(deduped)
    clean = recover_outliers(filled)
    repairs = repair_log(filled)
    recovered = int(repairs["verified"].sum()) if "verified" in repairs.columns else 0

    stages = [
        ("ต้นทาง", raw),
        ("แปลงชนิดข้อมูล", typed),
        ("ลบข้อมูลซ้ำ", deduped),
        ("จัดการค่าว่าง", filled),
        ("กู้คืนค่าผิดปกติ", clean),
    ]

    paths = {
        "clean": write_output(clean, _dataset_path("clean").name),
        "dedup": write_output(deduped, _dataset_path("dedup").name),
        "filled": write_output(filled, _dataset_path("filled").name),
        "repairs": write_output(repairs, "outlier_repair_report.csv"),
        "outliers": write_output(outlier_summary(filled), "outlier_summary.csv"),
        "duplicates": write_output(
            pd.DataFrame(
                [
                    {
                        "key": KEY_COLUMNS[0],
                        "before": key_duplicate["before"],
                        "after": key_duplicate["after"],
                        "removed": key_duplicate["removed"],
                    },
                    {
                        "key": "content",
                        "before": content_duplicate["before"],
                        "after": content_duplicate["after"],
                        "removed": content_duplicate["removed"],
                    },
                ]
            ),
            "duplicate_report.csv",
        ),
        "missing": write_output(missing_summary(raw, SCHEMA_COLUMNS), "missing_key_report.csv"),
        "audit": write_output(build_audit(stages), "clean_audit.csv"),
        "dictionary": write_output(dictionary_report(clean), "data_dictionary.csv"),
        "meta": write_output(
            dataset_meta_report(raw, clean, content_duplicate["removed"], recovered),
            "dataset_meta.csv",
        ),
        "steps": write_output(pipeline_steps_report(), "pipeline_steps.csv"),
        "fk": write_output(fk_match_report(clean, dimension_tables()), "fk_match_report.csv"),
    }

    clean.to_parquet(_dataset_path("clean").with_suffix(".parquet"), index=False)
    clean.to_excel(_dataset_path("clean").with_suffix(".xlsx"), index=False)

    return paths


def hash_outputs() -> dict[str, str]:
    """Fingerprint every CSV artefact so two runs can be compared."""
    return {
        path.name: hashlib.sha256(path.read_bytes()).hexdigest()[:16]
        for path in sorted(OUTPUT_DIR.glob("*.csv"))
    }


def verify_reproducible() -> bool:
    """Run the pipeline twice and confirm every CSV artefact is identical."""
    run()
    first = hash_outputs()
    run()
    second = hash_outputs()

    if first == second:
        print(f"reproducible: {len(first)} artefacts identical")
        return True

    print("NOT reproducible:")
    for name in sorted(set(first) | set(second)):
        if first.get(name) != second.get(name):
            print(f"  {name}: {first.get(name)} != {second.get(name)}")
    return False


def main() -> None:
    for label, path in run().items():
        print(f"{label:<12} {path.name}")
    print()
    verify_reproducible()


if __name__ == "__main__":
    main()