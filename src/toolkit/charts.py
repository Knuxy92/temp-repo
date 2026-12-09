"""Shared chart factory for the supermarket notebooks.

Every figure the notebooks show is built here once. Notebook 2 draws a chart when
the analysis needs it and notebook 3 labels the same chart, so both read the same
function instead of each keeping a private copy that can drift. Each function
builds a fresh figure and shows it, which is what the inline backend needs to
capture the image into the notebook.

The source file does not declare a currency, so every money axis is labelled
`หน่วยเงินตามต้นทาง` instead of guessing one.
"""

from __future__ import annotations

import matplotlib.pyplot as plt
import pandas as pd

BLUE = "#2F5BFF"
ORANGE = "#F08A00"
PURPLE = "#7B3FF2"
TEAL = "#0E9F8E"
GRAY = "#6B7280"

PALETTE5 = [BLUE, ORANGE, PURPLE, TEAL, GRAY]

MONEY = "หน่วยเงินตามต้นทาง"


def _finish(fig) -> None:
    """Lay out a figure and hand it to the inline backend."""
    fig.tight_layout()
    plt.show()


def total_histogram(
    df: pd.DataFrame,
    bins: int = 30,
    color: str = BLUE,
    title: str = "การกระจายของยอดขายต่อใบเสร็จ",
) -> None:
    """Basket total distribution as a histogram."""
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.hist(df["Total"].dropna(), bins=bins, color=color, edgecolor="white")
    ax.set_xlabel(f"ยอดรวมต่อใบเสร็จ ({MONEY})")
    ax.set_ylabel("จำนวนใบเสร็จ")
    ax.set_title(title)
    _finish(fig)


def quantity_histogram(
    df: pd.DataFrame,
    color: str = ORANGE,
    title: str = "การกระจายของจำนวนชิ้นต่อใบเสร็จ",
) -> None:
    """Items per receipt as a histogram over the integer support."""
    values = df["Quantity"].dropna().astype(int)
    bins = range(int(values.min()), int(values.max()) + 2)
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.hist(values, bins=bins, color=color, edgecolor="white", align="left")
    ax.set_xlabel("จำนวนชิ้นต่อใบเสร็จ")
    ax.set_ylabel("จำนวนใบเสร็จ")
    ax.set_title(title)
    _finish(fig)


def rating_boxplot(
    df: pd.DataFrame,
    color: str = TEAL,
    median_color: str = ORANGE,
    title: str = "การกระจายของคะแนนความพึงพอใจ",
) -> None:
    """Customer rating spread as a single box plot."""
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.boxplot(
        df["Rating"].dropna(),
        patch_artist=True,
        boxprops={"facecolor": color},
        medianprops={"color": median_color},
    )
    ax.set_ylabel("คะแนน (4.0 ถึง 10.0)")
    ax.set_title(title)
    _finish(fig)


def category_share(
    df: pd.DataFrame,
    column: str,
    color: str = BLUE,
    title: str | None = None,
) -> None:
    """Receipt counts per category as a bar chart."""
    counts = df[column].value_counts(dropna=False)
    fig, ax = plt.subplots(figsize=(9, 4))
    counts.plot.bar(ax=ax, color=color)
    ax.set_xlabel(column)
    ax.set_ylabel("จำนวนใบเสร็จ")
    ax.set_title(title or f"จำนวนใบเสร็จตาม {column}")
    ax.tick_params(axis="x", rotation=25)
    _finish(fig)


def category_share_pair(
    df: pd.DataFrame,
    first: str,
    second: str,
    colors: tuple[str, str] = (BLUE, PURPLE),
) -> None:
    """Two category shares side by side."""
    fig, axes = plt.subplots(1, 2, figsize=(14, 4))
    df[first].value_counts(dropna=False).plot.bar(ax=axes[0], color=colors[0])
    axes[0].set_ylabel("จำนวนใบเสร็จ")
    axes[0].set_title(f"จำนวนใบเสร็จตาม {first}")
    axes[0].tick_params(axis="x", rotation=25)
    df[second].value_counts(dropna=False).plot.bar(ax=axes[1], color=colors[1])
    axes[1].set_ylabel("จำนวนใบเสร็จ")
    axes[1].set_title(f"จำนวนใบเสร็จตาม {second}")
    axes[1].tick_params(axis="x", rotation=25)
    _finish(fig)


def mean_total_by_group(
    df: pd.DataFrame,
    column: str,
    color: str = BLUE,
    title: str | None = None,
) -> None:
    """Mean basket total per category as horizontal bars, lowest first."""
    series = df.groupby(column, observed=True)["Total"].mean().sort_values()
    fig, ax = plt.subplots(figsize=(9, 4))
    series.plot.barh(ax=ax, color=color)
    ax.set_xlabel(f"ยอดขายเฉลี่ยต่อใบเสร็จ ({MONEY})")
    ax.set_ylabel(column)
    ax.set_xlim(left=0)
    ax.set_title(title or f"ยอดขายเฉลี่ยต่อใบเสร็จตาม {column}")
    _finish(fig)


def total_by_group_boxplot(
    df: pd.DataFrame,
    column: str,
    color: str = BLUE,
    title: str | None = None,
) -> None:
    """Basket total spread per category as a box plot."""
    fig, ax = plt.subplots(figsize=(10, 4))
    df.boxplot(
        column="Total",
        by=column,
        ax=ax,
        grid=False,
        patch_artist=True,
        boxprops={"facecolor": color},
    )
    ax.set_xlabel(column)
    ax.set_ylabel(f"ยอดรวมต่อใบเสร็จ ({MONEY})")
    ax.set_title(title or f"การกระจายยอดขายแยก {column}")
    ax.tick_params(axis="x", rotation=20)
    plt.suptitle("")
    _finish(fig)


def correlation_heatmap(
    corr: pd.DataFrame,
    cmap: str = "Blues",
    title: str = "Heatmap ความสัมพันธ์",
) -> None:
    """Correlation matrix with the value printed in every cell."""
    labels = list(corr.columns)
    fig, ax = plt.subplots(figsize=(8, 6))
    image = ax.imshow(corr.values, cmap=cmap, vmin=-1, vmax=1)
    ax.set_xticks(range(len(labels)), labels, rotation=45, ha="right")
    ax.set_yticks(range(len(labels)), labels)
    for row in range(len(labels)):
        for column in range(len(labels)):
            value = corr.values[row, column]
            text = "n/a" if pd.isna(value) else f"{value:.2f}"
            ax.text(
                column,
                row,
                text,
                ha="center",
                va="center",
                color="white" if pd.isna(value) or abs(value) > 0.5 else "#14171F",
            )
    fig.colorbar(image, ax=ax, label="สหสัมพันธ์")
    ax.set_title(title)
    _finish(fig)


def quantity_total_scatter(
    df: pd.DataFrame,
    color: str = PURPLE,
    title: str = "ความสัมพันธ์จำนวนชิ้นกับยอดขาย",
) -> None:
    """Items per receipt against basket total as a scatter plot."""
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.scatter(df["Quantity"], df["Total"], alpha=0.35, color=color, s=18)
    ax.set_xlabel("จำนวนชิ้นต่อใบเสร็จ")
    ax.set_ylabel(f"ยอดรวมต่อใบเสร็จ ({MONEY})")
    ax.set_title(title)
    _finish(fig)


def daily_sales_line(
    df: pd.DataFrame,
    color: str = BLUE,
    trend_color: str = ORANGE,
    window: int = 7,
    title: str = "ยอดขายรายวันและค่าเฉลี่ยเคลื่อนที่",
) -> None:
    """Daily sales with a rolling mean, so trend and noise are both visible."""
    daily = df.groupby(df["Date"].dt.date, observed=True)["Total"].sum()
    daily.index = pd.to_datetime(daily.index)
    rolling = daily.rolling(window, min_periods=1).mean()

    fig, ax = plt.subplots(figsize=(14, 4))
    ax.plot(daily.index, daily.values, color=color, linewidth=1.1, label="ยอดขายรายวัน")
    ax.plot(
        rolling.index,
        rolling.values,
        color=trend_color,
        linewidth=2.4,
        label=f"ค่าเฉลี่ยเคลื่อนที่ {window} วัน",
    )
    ax.set_xlabel("วันที่")
    ax.set_ylabel(f"ยอดขายรวมต่อวัน ({MONEY})")
    ax.set_title(title)
    ax.legend()
    _finish(fig)


def monthly_sales_bar(
    df: pd.DataFrame,
    color: str = TEAL,
    title: str = "ยอดขายรวมรายเดือน",
) -> None:
    """Monthly sales totals as a bar chart."""
    monthly = df.groupby(df["Date"].dt.strftime("%Y-%m"), observed=True)["Total"].sum()
    fig, ax = plt.subplots(figsize=(8, 4))
    monthly.plot.bar(ax=ax, color=color)
    ax.set_xlabel("เดือน")
    ax.set_ylabel(f"ยอดขายรวม ({MONEY})")
    ax.set_title(title)
    ax.tick_params(axis="x", rotation=0)
    _finish(fig)


def hour_sales_bar(
    df: pd.DataFrame,
    color: str = ORANGE,
    title: str = "ยอดขายรวมตามชั่วโมงที่ขาย",
) -> None:
    """Sales totals per hour of the day as a bar chart."""
    hours = df["Time"].str.slice(0, 2).astype(int)
    totals = df.groupby(hours, observed=True)["Total"].sum()
    fig, ax = plt.subplots(figsize=(10, 4))
    totals.plot.bar(ax=ax, color=color)
    ax.set_xlabel("ชั่วโมง (เวลาเปิดร้าน 10:00 ถึง 20:00)")
    ax.set_ylabel(f"ยอดขายรวม ({MONEY})")
    ax.set_title(title)
    ax.tick_params(axis="x", rotation=0)
    _finish(fig)


def product_line_gender_heatmap(
    df: pd.DataFrame,
    cmap: str = "Blues",
    title: str = "ยอดขายเฉลี่ยต่อใบเสร็จ แยกหมวดสินค้ากับเพศ",
) -> None:
    """Mean basket total for each product-line and gender pair."""
    pivot = df.pivot_table(
        index="Product line",
        columns="Gender",
        values="Total",
        aggfunc="mean",
        observed=True,
    )
    fig, ax = plt.subplots(figsize=(8, 5))
    image = ax.imshow(pivot.values, cmap=cmap)
    ax.set_xticks(range(pivot.shape[1]), list(pivot.columns))
    ax.set_yticks(range(pivot.shape[0]), list(pivot.index))
    for row in range(pivot.shape[0]):
        for column in range(pivot.shape[1]):
            value = pivot.values[row, column]
            ax.text(
                column,
                row,
                f"{value:,.0f}",
                ha="center",
                va="center",
                color="white" if value > pivot.values.mean() else "#14171F",
            )
    fig.colorbar(image, ax=ax, label=f"ยอดขายเฉลี่ย ({MONEY})")
    ax.set_title(title)
    _finish(fig)


def outlier_count_bar(
    summary: pd.DataFrame,
    color: str = PURPLE,
    title: str = "จำนวนค่าที่อยู่นอกเกณฑ์ IQR รายคอลัมน์",
) -> None:
    """Per-column IQR outlier counts as horizontal bars."""
    frame = summary.sort_values("outliers")
    fig, ax = plt.subplots(figsize=(9, 4))
    ax.barh(frame["column"], frame["outliers"], color=color)
    ax.set_xlabel("จำนวนแถว")
    ax.set_ylabel("คอลัมน์")
    ax.set_title(title)
    _finish(fig)


def missing_share_bar(
    df: pd.DataFrame,
    color: str = GRAY,
    title: str = "สัดส่วนค่าที่ขาดหายรายคอลัมน์",
) -> None:
    """Missing share per column, with the scale left at 0 to 1 percent."""
    share = (df.isna().mean() * 100).sort_values()
    fig, ax = plt.subplots(figsize=(9, 6))
    share.plot.barh(ax=ax, color=color)
    ax.set_xlabel("สัดส่วนค่าที่ขาดหาย (เปอร์เซ็นต์)")
    ax.set_ylabel("คอลัมน์")
    ax.set_xlim(0, 1)
    ax.set_title(title)
    _finish(fig)


def issue_flag_map(
    df: pd.DataFrame,
    title: str = "แผนที่แถวที่ติดธงค่าที่เป็นไปไม่ได้",
) -> None:
    """Map of the flag column down the rows, so agreement is visible at a glance."""
    flags = df["issue_flag"].astype(str).str.lower().eq("true").to_numpy().reshape(-1, 1)
    fig, ax = plt.subplots(figsize=(4, 8))
    ax.imshow(flags, aspect="auto", cmap="Reds", interpolation="nearest")
    ax.set_xticks([0], ["issue_flag"])
    ax.set_ylabel("แถว")
    ax.set_title(title)
    _finish(fig)


def overview_panels(df: pd.DataFrame, colors: list[str] | None = None) -> None:
    """Six panels that match chart type to purpose, for the communication section."""
    palette = colors or PALETTE5

    by_line = df.groupby("Product line", observed=True)["Total"].sum().sort_values()
    payment = df["Payment"].value_counts()
    by_branch = df.groupby("Branch", observed=True)["Total"].mean().sort_values()
    daily = df.groupby(df["Date"].dt.date, observed=True)["Total"].sum()

    fig, axes = plt.subplots(3, 2, figsize=(14, 13))

    by_line.plot.barh(ax=axes[0, 0], color=palette[0])
    axes[0, 0].set_xlabel(f"ยอดขายรวม ({MONEY})")
    axes[0, 0].set_ylabel("หมวดสินค้า")
    axes[0, 0].set_title("เปรียบเทียบ: ยอดขายรวมรายหมวดสินค้า (bar)")

    axes[0, 1].hist(df["Total"].dropna(), bins=30, color=palette[1], edgecolor="white")
    axes[0, 1].set_xlabel(f"ยอดรวมต่อใบเสร็จ ({MONEY})")
    axes[0, 1].set_ylabel("จำนวนใบเสร็จ")
    axes[0, 1].set_title("การกระจาย: ยอดขายต่อใบเสร็จ (histogram)")

    axes[1, 0].scatter(df["Quantity"], df["Total"], alpha=0.3, color=palette[2], s=16)
    axes[1, 0].set_xlabel("จำนวนชิ้นต่อใบเสร็จ")
    axes[1, 0].set_ylabel(f"ยอดรวมต่อใบเสร็จ ({MONEY})")
    axes[1, 0].set_title("ความสัมพันธ์: จำนวนชิ้นกับยอดขาย (scatter)")

    payment.plot.bar(ax=axes[1, 1], color=palette[3])
    axes[1, 1].set_xlabel("วิธีชำระเงิน")
    axes[1, 1].set_ylabel("จำนวนใบเสร็จ")
    axes[1, 1].set_title("สัดส่วน: จำนวนใบเสร็จตามวิธีชำระเงิน (bar)")
    axes[1, 1].tick_params(axis="x", rotation=15)

    axes[2, 0].plot(
        pd.to_datetime(list(daily.index)),
        daily.values,
        color=palette[0],
        linewidth=1.0,
    )
    axes[2, 0].set_xlabel("วันที่")
    axes[2, 0].set_ylabel(f"ยอดขายรวมต่อวัน ({MONEY})")
    axes[2, 0].set_title("อนุกรมเวลา: ยอดขายรายวัน (line)")

    by_branch.plot.barh(ax=axes[2, 1], color=palette[4])
    axes[2, 1].set_xlabel(f"ยอดขายเฉลี่ยต่อใบเสร็จ ({MONEY})")
    axes[2, 1].set_ylabel("สาขา")
    axes[2, 1].set_xlim(left=0)
    axes[2, 1].set_title("เปรียบเทียบกลุ่ม: ยอดขายเฉลี่ยรายสาขา (bar)")

    _finish(fig)
