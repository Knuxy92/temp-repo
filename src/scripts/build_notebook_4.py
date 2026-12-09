import json
import uuid
from pathlib import Path

NB = Path(__file__).resolve().parents[1] / "notebook" / "4_eda_insight.ipynb"

BOOT = "\n".join([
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

SETUP = "\n".join([
    "from pipeline import load_clean, plot_setup",
    "import matplotlib.pyplot as plt",
    "import pandas as pd",
    "",
    "plot_setup()",
    "df = load_clean()",
    "df['issue_flag'] = df['issue_flag'].astype(str).str.lower().eq('true')",
    "df['hour'] = df['Time'].str.slice(0, 2).astype(int)",
    "",
    "n = len(df)",
    "total = df['Total'].sum()",
    "mean_total = df['Total'].mean()",
    "median_total = df['Total'].median()",
    "first_day = df['Date'].min().date()",
    "last_day = df['Date'].max().date()",
    "days = df['Date'].dt.date.nunique()",
    "",
    "print(f'{n:,} ใบเสร็จ · ยอดขายรวม {total:,.0f} หน่วยเงินตามต้นทาง')",
    "print(f'ยอดเฉลี่ย {mean_total:,.0f} · ค่ากลาง {median_total:,.0f}')",
    "print(f'ช่วงข้อมูล {first_day} ถึง {last_day} · {days} วันที่มีการขาย')",
])


def md(text):
    return {"cell_type": "markdown", "id": uuid.uuid4().hex[:8], "metadata": {}, "source": text}


def code(src):
    return {
        "cell_type": "code",
        "execution_count": None,
        "id": uuid.uuid4().hex[:8],
        "metadata": {},
        "outputs": [],
        "source": src,
    }


cells = [
    md("# สรุป EDA และข้อเห็น — ยอดขายซูเปอร์มาร์เก็ต\n\n"
       "เล่าเรื่องชุดข้อมูลใบเสร็จซูเปอร์มาร์เก็ตครั้งเดียวจบ อ่านง่าย ไม่ต้องรู้โค้ด "
       "แต่ละหัวข้อมีกราฟ สิ่งที่เห็น (What) ความหมาย (So What) และข้อเสนอ (Now What)"),
    code(BOOT),
    md("## ภาพรวม\n---------\n\n"
       "หนึ่งแถวคือหนึ่งใบเสร็จ มีตัวเลขการเงินห้าคอลัมน์ที่คำนวณจากสูตรเดียวกัน "
       "หมวดสินค้าและสาขาแยกไว้ต่างหาก และมีคอลัมน์วันที่กับเวลาที่ใช้วิเคราะห์ช่วงขายได้จริง"),
    code(SETUP),
    md("## 1. สามสาขาขายได้พอ ๆ กัน\n---------\n\n"
       "กราฟแท่งแสดงยอดขายรวมของแต่ละสาขา พร้อมจำนวนใบเสร็จกำกับ"),
    code("\n".join([
        "by_branch = (",
        "    df.groupby('Branch', observed=True)",
        "      .agg(n=('Total', 'size'), total=('Total', 'sum'), mean=('Total', 'mean'))",
        "      .sort_values('total', ascending=False)",
        ")",
        "city = df.groupby('Branch', observed=True)['City'].first()",
        "",
        "fig, ax = plt.subplots(figsize=(8, 4))",
        "by_branch['total'].plot.bar(ax=ax, color='#2F5BFF')",
        "ax.set_xlabel('สาขา')",
        "ax.set_ylabel('ยอดขายรวม (หน่วยเงินตามต้นทาง)')",
        "ax.set_title('ยอดขายรวมรายสาขา')",
        "ax.set_xticklabels([f'{b}\\n{city[b]}' for b in by_branch.index], rotation=0)",
        "plt.tight_layout()",
        "plt.show()",
        "",
        "best = by_branch['total'].idxmax()",
        "worst = by_branch['total'].idxmin()",
        "gap = (by_branch['total'].max() - by_branch['total'].min()) / by_branch['total'].min() * 100",
        "print(f'What — {best} นำที่ {by_branch.loc[best, \"total\"]:,.0f} และ {worst} ท้ายที่ {by_branch.loc[worst, \"total\"]:,.0f} ห่างกัน {gap:.1f}%')",
        "print(f'So What — สามสาขาใกล้เคียงกันมาก จำนวนใบเสร็จก็ใกล้กัน ({by_branch[\"n\"].min():,} ถึง {by_branch[\"n\"].max():,} ใบ)')",
        "print('Now What — เทียบสาขาด้วยยอดต่อใบเสร็จ ไม่ใช่ยอดรวม เพราะขนาดการขายเท่ากันอยู่แล้ว')",
    ])),
    md("## 2. หมวดสินค้าต่างกันที่จำนวนครั้ง ไม่ใช่ยอดต่อครั้ง\n---------\n\n"
       "กราฟแท่งแสดงยอดขายรวมรายหมวดสินค้า และกราฟเส้นแสดงยอดเฉลี่ยต่อใบเสร็จของหมวดเดียวกัน"),
    code("\n".join([
        "by_line = (",
        "    df.groupby('Product line', observed=True)",
        "      .agg(n=('Total', 'size'), total=('Total', 'sum'), mean=('Total', 'mean'))",
        "      .sort_values('total')",
        ")",
        "",
        "fig, axes = plt.subplots(1, 2, figsize=(14, 4))",
        "by_line['total'].plot.barh(ax=axes[0], color='#F08A00')",
        "axes[0].set_xlabel('ยอดขายรวม (หน่วยเงินตามต้นทาง)')",
        "axes[0].set_ylabel('หมวดสินค้า')",
        "axes[0].set_title('ยอดขายรวมรายหมวด')",
        "by_line['mean'].plot.barh(ax=axes[1], color='#7B3FF2')",
        "axes[1].set_xlabel('ยอดเฉลี่ยต่อใบเสร็จ (หน่วยเงินตามต้นทาง)')",
        "axes[1].set_ylabel('หมวดสินค้า')",
        "axes[1].set_title('ยอดเฉลี่ยต่อใบเสร็จรายหมวด')",
        "axes[1].set_xlim(0, by_line['mean'].max() * 1.15)",
        "plt.tight_layout()",
        "plt.show()",
        "",
        "top = by_line['total'].idxmax()",
        "low = by_line['total'].idxmin()",
        "spread = (by_line['mean'].max() - by_line['mean'].min()) / by_line['mean'].min() * 100",
        "print(f'What — {top} ทำยอดรวมสูงสุด {by_line.loc[top, \"total\"]:,.0f} และ {low} ต่ำสุด {by_line.loc[low, \"total\"]:,.0f}')",
        "print(f'What — แต่ยอดเฉลี่ยต่อใบเสร็จทุกหมวดต่างกันเพียง {spread:.1f}%')",
        "print('So What — หมวดที่ชนะคือหมวดที่ถูกซื้อบ่อยกว่า ไม่ได้ขายแพงกว่าต่อครั้ง')",
        "print('Now What — เพิ่มจำนวนครั้งที่ขายหมวดนำ ด้วยการวางตำแหน่งและโปรโมชัน ไม่ใช่ขึ้นราคา')",
    ])),
    md("## 3. ยอดขายแกว่งรายวัน แต่ไม่ไต่ขึ้นหรือลง\n---------\n\n"
       "กราฟเส้นแสดงยอดขายรายวันตลอดสามเดือน พร้อมค่าเฉลี่ยเคลื่อนที่เจ็ดวัน"),
    code("\n".join([
        "daily = df.groupby(df['Date'].dt.date, observed=True)['Total'].sum()",
        "daily.index = pd.to_datetime(list(daily.index))",
        "rolling = daily.rolling(7, min_periods=1).mean()",
        "",
        "fig, ax = plt.subplots(figsize=(14, 4))",
        "ax.plot(daily.index, daily.values, color='#2F5BFF', linewidth=1.0, label='ยอดขายรายวัน')",
        "ax.plot(rolling.index, rolling.values, color='#F08A00', linewidth=2.4, label='ค่าเฉลี่ยเคลื่อนที่ 7 วัน')",
        "ax.set_xlabel('วันที่')",
        "ax.set_ylabel('ยอดขายรวมต่อวัน (หน่วยเงินตามต้นทาง)')",
        "ax.set_title('ยอดขายรายวันและค่าเฉลี่ยเคลื่อนที่')",
        "ax.legend()",
        "plt.tight_layout()",
        "plt.show()",
        "",
        "first_week = rolling.iloc[:7].mean()",
        "last_week = rolling.iloc[-7:].mean()",
        "shift = (last_week - first_week) / first_week * 100",
        "print(f'What — ยอดเฉลี่ยสัปดาห์แรก {first_week:,.0f} สัปดาห์สุดท้าย {last_week:,.0f} เปลี่ยน {shift:+.1f}%')",
        "print(f'So What — ค่าเฉลี่ยเคลื่อนที่แทบไม่เอียงขึ้นหรือลงตลอด {days} วันที่มีการขาย')",
        "print('Now What — ตั้งเป้ายอดรายวันจากค่ากลางของช่วงนี้ ไม่ใช่จากวันเดียวที่พีค')",
    ])),
    md("## 4. ช่วงหนึ่งทุ่มคือชั่วโมงที่ทำเงินสูงสุด\n---------\n\n"
       "กราฟแท่งแสดงยอดขายรวมของแต่ละชั่วโมงที่เปิดขาย"),
    code("\n".join([
        "hours = df.groupby('hour', observed=True)['Total'].sum()",
        "",
        "fig, ax = plt.subplots(figsize=(10, 4))",
        "hours.plot.bar(ax=ax, color='#0E9F8E')",
        "ax.set_xlabel('ชั่วโมง (เวลาเปิดร้าน 10:00 ถึง 20:00)')",
        "ax.set_ylabel('ยอดขายรวม (หน่วยเงินตามต้นทาง)')",
        "ax.set_title('ยอดขายรวมตามชั่วโมง')",
        "ax.tick_params(axis='x', rotation=0)",
        "plt.tight_layout()",
        "plt.show()",
        "",
        "peak = hours.idxmax()",
        "runner_up = hours.drop(peak).idxmax()",
        "low_hour = hours.idxmin()",
        "peak_share = hours.max() / hours.sum() * 100",
        "print(f'What — ชั่วโมง {peak}:00 ทำยอดสูงสุด {hours.max():,.0f} คิดเป็น {peak_share:.1f}% ของยอดทั้งวัน และ {low_hour}:00 ต่ำสุด {hours.min():,.0f}')",
        "print(f'So What — ชั่วโมง {peak}:00 สูงกว่าอันดับสองคือ {runner_up}:00 อยู่ {hours.max() - hours[runner_up]:,.0f} ทั้งที่ร้านเปิดเท่ากันทุกชั่วโมง')",
        "print('Now What — จัดกำลังคนให้พร้อมก่อนช่วงบ่ายและช่วงหนึ่งทุ่ม ไม่ใช่กระจายเท่ากันทั้งวัน')",
    ])),
    md("## 5. วิธีจ่ายกระจายเท่ากัน และคะแนนไม่ผูกกับยอดซื้อ\n---------\n\n"
       "กราฟแท่งแสดงจำนวนใบเสร็จตามวิธีชำระเงิน และฮิสโทแกรมคะแนนความพึงพอใจ"),
    code("\n".join([
        "payment = df['Payment'].value_counts()",
        "member_share = (df['Customer type'] == 'Member').mean() * 100",
        "",
        "fig, axes = plt.subplots(1, 2, figsize=(14, 4))",
        "payment.plot.bar(ax=axes[0], color='#2F5BFF')",
        "axes[0].set_xlabel('วิธีชำระเงิน')",
        "axes[0].set_ylabel('จำนวนใบเสร็จ')",
        "axes[0].set_title('จำนวนใบเสร็จตามวิธีชำระเงิน')",
        "axes[0].tick_params(axis='x', rotation=15)",
        "axes[1].hist(df['Rating'].dropna(), bins=24, color='#7B3FF2', edgecolor='white')",
        "axes[1].set_xlabel('คะแนนความพึงพอใจ')",
        "axes[1].set_ylabel('จำนวนใบเสร็จ')",
        "axes[1].set_title('การกระจายของคะแนนความพึงพอใจ')",
        "plt.tight_layout()",
        "plt.show()",
        "",
        "corr_rating = df['Rating'].corr(df['Total'])",
        "print(f'What — วิธีจ่ายที่ใช้มากสุดคือ {payment.idxmax()} {payment.max():,} ใบ และลูกค้าสมาชิกคิดเป็น {member_share:.1f}% ของทั้งหมด')",
        "print(f'What — วิธีจ่ายทั้งสามแบบใกล้เคียงกันมาก ({payment.min():,} ถึง {payment.max():,} ใบ)')",
        "print(f'What — ความสัมพันธ์ระหว่างคะแนนกับยอดซื้ออยู่ที่ {corr_rating:+.3f}')",
        "print('So What — ลูกค้าจ่ายมากไม่ได้แปลว่าพอใจมาก ปัญหาบริการจึงไม่ถูกสะท้อนในยอดขาย')",
        "print('Now What — เก็บความคิดเห็นเป็นข้อความคู่กับคะแนน เพื่อหาสาเหตุที่ตัวเลขบอกไม่ได้')",
    ])),
    md("## สรุป\n---------\n\n"
       "- สามสาขาขายได้ใกล้กันมาก ยอดต่อใบเสร็จจึงเป็นตัววัดที่ยุติธรรมกว่ายอดรวม\n"
       "- หมวดสินค้าต่างกันที่จำนวนครั้งที่ขายได้ ไม่ใช่ราคาต่อครั้ง\n"
       "- ยอดขายแกว่งรายวันแต่ไม่มีแนวโน้มขึ้นหรือลงในสามเดือน\n"
       "- ช่วงเย็นคือช่วงที่ทำยอดได้มากที่สุด ควรจัดกำลังคนให้พร้อม\n"
       "- คะแนนความพึงพอใจไม่สัมพันธ์กับยอดซื้อ ต้องฟังเสียงลูกค้าเป็นข้อความเพิ่ม\n\n"
       "**ข้อจำกัด** — ข้อมูลมีเพียงไตรมาสแรกของปีเดียว ต้นทางไม่ระบุสกุลเงิน "
       "และตัวเลขทั้งหมดในสมุดนี้คำนวณจากข้อมูลจริงทุกครั้ง"),
    code("\n".join([
        "print('สรุปตัวเลขจากข้อมูล')",
        "print(f'ใบเสร็จทั้งหมด {n:,} · ยอดขายรวม {total:,.0f} หน่วยเงินตามต้นทาง')",
        "print(f'ยอดเฉลี่ย {mean_total:,.0f} · ค่ากลาง {median_total:,.0f} · ช่วง {first_day} ถึง {last_day}')",
        "print(f'สาขาที่นำ {by_branch[\"total\"].idxmax()} · หมวดที่นำ {by_line[\"total\"].idxmax()} · ชั่วโมงที่นำ {hours.idxmax()}:00')",
        "print(f'แถวติดธง {int(df[\"issue_flag\"].sum())} · ค่าว่างรวม {int(df.isna().sum().sum())}')",
    ])),
]

nb = {
    "cells": cells,
    "metadata": {
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python"},
    },
    "nbformat": 4,
    "nbformat_minor": 5,
}

NB.write_text(json.dumps(nb, ensure_ascii=False, indent=1), encoding="utf-8")
print("wrote", NB, "cells", len(cells))
