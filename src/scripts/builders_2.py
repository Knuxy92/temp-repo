from build_notebooks import markdown, code, write_notebook

BOOT = "\n".join(
    [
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
    ]
)

HEADER = """import pandas as pd
from pipeline import DATE_COLUMNS, load_clean

NUMERIC = ['Unit price', 'Quantity', 'Tax 5%', 'Total', 'cogs', 'gross income', 'Rating']
CATEGORY = ['Branch', 'City', 'Customer type', 'Gender', 'Product line', 'Payment']

df = load_clean()
df['issue_flag'] = df['issue_flag'].astype(str).str.lower().eq('true')
df.shape"""

CLEAN = """from pipeline import load_clean

clean = load_clean()
clean['issue_flag'] = clean['issue_flag'].astype(str).str.lower().eq('true')
clean.shape"""

PLOT = "import matplotlib.pyplot as plt\nfrom pipeline import plot_setup\n\nplot_setup()"

BLUE = "#2F5BFF"
ORANGE = "#F08A00"
PURPLE = "#7B3FF2"
TEAL = "#0E9F8E"


def summary(what: str, so: str, now: str) -> dict:
    return markdown(f"## สรุป\n\n**What** — {what}\n\n**So What** — {so}\n\n**Now What** — {now}")


def part_2_1_1() -> list:
    cells = [
        markdown(
            "## 2.1.1 ภาพรวมชุดข้อมูล\n---------\n\n"
            "**เกณฑ์:** ภาพรวมชุดข้อมูลและชนิดตัวแปร (ตัวเลข/หมวด/วันที่)\n\n"
            "**คำถาม:** ชุดข้อมูลมีอะไร และแต่ละตัวเป็นชนิดใด"
        ),
        code(HEADER),
        markdown("## ขั้นที่ 1 — ขนาดและหัวตาราง"),
        code("df.head()"),
        markdown("## ขั้นที่ 2 — ชนิดข้อมูลจริง"),
        code("df.dtypes"),
        markdown("## ขั้นที่ 3 — จัดกลุ่มชนิดตัวแปร"),
        code(
            "kind = pd.DataFrame(\n"
            "    {\n"
            "        'column': df.columns,\n"
            "        'dtype': [str(t) for t in df.dtypes],\n"
            "        'role': [\n"
            "            'key'\n"
            "            if c == 'Invoice ID'\n"
            "            else 'date'\n"
            "            if c in DATE_COLUMNS\n"
            "            else 'numeric'\n"
            "            if c in NUMERIC\n"
            "            else 'constant'\n"
            "            if c == 'gross margin percentage'\n"
            "            else 'category'\n"
            "            if c in CATEGORY\n"
            "            else 'text'\n"
            "            for c in df.columns\n"
            "        ],\n"
            "    }\n"
            ")\n"
            "display(kind)\n"
            "print(kind['role'].value_counts().to_string())"
        ),
        summary(
            "ชุดข้อมูลมีหนึ่งใบเสร็จต่อแถว แยกเป็นคีย์ วันที่ ตัวเลข หมวด และค่าคงที่หนึ่งตัว",
            "โครงสร้างนี้ใช้กติกาเดียวได้ทุกกราฟในหมวด 2 เพราะชนิดตัวแปรถูกกำหนดจากข้อมูลจริง",
            "ดูสถิติสรุปใน 2.1.2 และการกระจายใน 2.1.3",
        ),
    ]

    return cells


def part_2_1_2() -> list:
    cells = [
        markdown(
            "## 2.1.2 สถิติสรุปตัวเลข\n---------\n\n"
            "**เกณฑ์:** mean/median/std/IQR/min-max ของตัวแปรสำคัญ\n\n"
            "**คำถาม:** ตัวแปรตัวเลขมีค่ากลางและการกระจายอย่างไร"
        ),
        code(HEADER),
        markdown("## ขั้นที่ 1 — สถิติสรุปมาตรฐาน"),
        code("display(df[NUMERIC].describe().T)"),
        markdown("## ขั้นที่ 2 — เพิ่ม median และ IQR"),
        code(
            "rows = []\n"
            "for col in NUMERIC:\n"
            "    s = df[col].dropna()\n"
            "    q1, q3 = s.quantile(0.25), s.quantile(0.75)\n"
            "    rows.append(\n"
            "        {\n"
            "            'column': col,\n"
            "            'mean': round(s.mean(), 2),\n"
            "            'median': round(s.median(), 2),\n"
            "            'std': round(s.std(), 2),\n"
            "            'iqr': round(q3 - q1, 2),\n"
            "            'min': round(s.min(), 2),\n"
            "            'max': round(s.max(), 2),\n"
            "        }\n"
            "    )\n"
            "stat = pd.DataFrame(rows)\n"
            "display(stat)"
        ),
        markdown("## ขั้นที่ 3 — ค่าเฉลี่ยกับค่ากลางต่างกันแค่ไหน"),
        code(
            "stat['mean_minus_median'] = (stat['mean'] - stat['median']).round(2)\n"
            "display(stat[['column', 'mean', 'median', 'mean_minus_median']])"
        ),
        markdown("## ขั้นที่ 4 — ค่าคงที่"),
        code(
            "print('gross margin percentage ค่าที่พบ:', df['gross margin percentage'].unique())\n"
            "print('ส่วนเบี่ยงเบนมาตรฐาน:', df['gross margin percentage'].std())\n"
            "print('อัตรากำไรขั้นต้นจึงเท่ากันทุกแถว และไม่ควรใช้วิเคราะห์ความต่าง')"
        ),
        summary(
            "ตัวแปรตัวเลขทุกตัวมีสถิติสรุปครบ และยอดขายมีค่าเฉลี่ยสูงกว่าค่ากลางชัด",
            "ส่วนที่ต่างบอกว่ามีใบเสร็จยอดใหญ่ดึงค่าเฉลี่ยขึ้น รายงานยอดขายจึงควรใช้ค่ากลางคู่กัน",
            "ดูภาพการกระจายใน 2.1.3 และตรวจค่าสุดโต่งใน 2.3.1",
        ),
    ]

    return cells


def part_2_1_3() -> list:
    cells = [
        markdown(
            "## 2.1.3 การกระจายของตัวแปร\n---------\n\n"
            "**เกณฑ์:** histogram หรือ boxplot อย่างน้อย 2 ตัวแปรที่เกี่ยวกับโจทย์\n\n"
            "**คำถาม:** ยอดขายต่อใบเสร็จ จำนวนชิ้น และคะแนนความพึงพอใจ กระจายตัวอย่างไร"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — Histogram ยอดขาย"),
        code("from toolkit.charts import total_histogram\n\ntotal_histogram(df)"),
        markdown("## ขั้นที่ 2 — Histogram จำนวนชิ้น"),
        code("from toolkit.charts import quantity_histogram\n\nquantity_histogram(df)"),
        markdown("## ขั้นที่ 3 — Boxplot คะแนนความพึงพอใจ"),
        code("from toolkit.charts import rating_boxplot\n\nrating_boxplot(df)"),
        markdown("## ขั้นที่ 4 — ตัวเลขประกอบการอ่านกราฟ"),
        code(
            "print('ยอดขายต่อใบเสร็จ: ค่ากลาง', round(df['Total'].median(), 2), 'ค่าเฉลี่ย', round(df['Total'].mean(), 2))\n"
            "print('ยอดสูงสุด:', round(df['Total'].max(), 2), 'ต่ำสุด:', round(df['Total'].min(), 2))\n"
            "print('จำนวนชิ้น: ค่ากลาง', df['Quantity'].median(), 'สูงสุด', df['Quantity'].max())\n"
            "print('คะแนน: ค่ากลาง', round(df['Rating'].median(), 2), 'ต่ำสุด', round(df['Rating'].min(), 2), 'สูงสุด', round(df['Rating'].max(), 2))"
        ),
        summary(
            "ยอดขายกระจายเบี้ยวไปทางค่ามาก จำนวนชิ้นกระจุกที่ค่าต่ำ และคะแนนความพึงพอใจกระจายค่อนข้างสม่ำเสมอ",
            "ยอดขายแบบเบี้ยวขวาทำให้ค่าเฉลี่ยสูงกว่าค่ากลาง การรายงานจึงต้องดูทั้งสองค่า",
            "ตรวจค่าผิดปกติอย่างเป็นระบบใน 2.3.1",
        ),
    ]

    return cells


def part_2_1_4() -> list:
    cells = [
        markdown(
            "## 2.1.4 สมดุลคลาสและสัดส่วนหมวด\n---------\n\n"
            "**เกณฑ์:** สมดุลคลาสหรือสัดส่วนหมวดเมื่อมีตัวแปรหมวดหมู่\n\n"
            "**คำถาม:** หมวดสินค้า สาขา และวิธีชำระเงินมีสัดส่วนอย่างไร"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — สัดส่วนหมวดสินค้า"),
        code(
            "cat = df['Product line'].value_counts(dropna=False)\n"
            "display(pd.DataFrame({'count': cat, 'share_pct': (cat / len(df) * 100).round(2)}))"
        ),
        markdown("## ขั้นที่ 2 — สัดส่วนหมวดอื่น"),
        code(
            "for col in ['Branch', 'Payment', 'Customer type', 'Gender']:\n"
            "    counts = df[col].value_counts(dropna=False)\n"
            "    print(col)\n"
            "    display(pd.DataFrame({'count': counts, 'share_pct': (counts / len(df) * 100).round(2)}))"
        ),
        markdown("## ขั้นที่ 3 — ภาพสัดส่วน"),
        code(
            "from toolkit.charts import category_share_pair\n\n"
            "category_share_pair(df, 'Product line', 'Payment')"
        ),
        summary(
            "ทุกหมวดมีสมาชิกครบและสัดส่วนใกล้เคียงกัน สาขาสามแห่งมีจำนวนใบเสร็จพอ ๆ กัน",
            "ข้อมูลหมวดสมดุลดี จึงเทียบยอดขายข้ามกลุ่มได้โดยไม่ต้องถ่วงน้ำหนักจำนวน",
            "เปรียบเทียบยอดขายข้ามกลุ่มใน 2.2.3 และดูปฏิสัมพันธ์ใน 2.2.4",
        ),
    ]

    return cells


def part_2_2_1() -> list:
    cells = [
        markdown(
            "## 2.2.1 แนวโน้มตามเวลา\n---------\n\n"
            "**เกณฑ์:** กราฟเส้น ฤดูกาล หรือค่าเฉลี่ยเคลื่อนที่\n\n"
            "**คำถาม:** ยอดขายเปลี่ยนไปตามวันและเดือนอย่างไร และขายดีช่วงเวลาใด"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — ตรวจคอลัมน์เวลาและช่วงข้อมูล"),
        code(
            "print('ชนิดคอลัมน์ Date:', df['Date'].dtype)\n"
            "print('ช่วงข้อมูล:', df['Date'].min().date(), 'ถึง', df['Date'].max().date())\n"
            "print('จำนวนวันที่มีการขาย:', df['Date'].dt.date.nunique())\n"
            "print('ช่วงเวลาในหนึ่งวัน:', df['Time'].min(), 'ถึง', df['Time'].max())"
        ),
        markdown("## ขั้นที่ 2 — ยอดขายรายวันกับค่าเฉลี่ยเคลื่อนที่"),
        code("from toolkit.charts import daily_sales_line\n\ndaily_sales_line(df)"),
        markdown("## ขั้นที่ 3 — ยอดขายรายเดือน"),
        code("from toolkit.charts import monthly_sales_bar\n\nmonthly_sales_bar(df)"),
        markdown("## ขั้นที่ 4 — ยอดขายตามชั่วโมง"),
        code("from toolkit.charts import hour_sales_bar\n\nhour_sales_bar(df)"),
        markdown("## ขั้นที่ 5 — ตัวเลขประกอบ"),
        code(
            "daily = df.groupby(df['Date'].dt.date, observed=True)['Total'].sum()\n"
            "hours = df.groupby(df['Time'].str.slice(0, 2).astype(int), observed=True)['Total'].sum()\n"
            "print('ยอดขายรายวัน เฉลี่ย:', round(daily.mean(), 2), 'สูงสุด:', round(daily.max(), 2), 'ต่ำสุด:', round(daily.min(), 2))\n"
            "print('วันที่ขายดีที่สุด:', daily.idxmax(), 'วันที่ขายน้อยที่สุด:', daily.idxmin())\n"
            "print('ชั่วโมงที่ขายดีที่สุด:', int(hours.idxmax()), 'น.', 'ยอดรวม', round(hours.max(), 2))\n"
            "print('ชั่วโมงที่ขายน้อยที่สุด:', int(hours.idxmin()), 'น.', 'ยอดรวม', round(hours.min(), 2))"
        ),
        summary(
            "ยอดขายรายวันแกว่งรอบค่าเฉลี่ยเคลื่อนที่ ไม่มีแนวโน้มขึ้นหรือลงชัดในสามเดือน "
            "และยอดรวมสูงสุดกระจุกอยู่ที่สองชั่วโมงคือช่วงบ่ายกับช่วงหนึ่งทุ่ม",
            "ข้อมูลครอบคลุมเพียงไตรมาสแรกของปีเดียว จึงบอกได้แค่รูปแบบระยะสั้น ไม่ใช่ฤดูกาลทั้งปี",
            "ตรวจความสัมพันธ์เชิงตัวเลขใน 2.2.2 และการเปรียบเทียบข้ามกลุ่มใน 2.2.3",
        ),
    ]

    return cells


def part_2_2_2() -> list:
    cells = [
        markdown(
            "## 2.2.2 ความสัมพันธ์เชิงตัวเลข\n---------\n\n"
            "**เกณฑ์:** heatmap หรือคู่ตัวแปรสำคัญ พร้อมวิเคราะห์ทิศทางและความแรง\n\n"
            "**คำถาม:** ตัวแปรตัวเลขสัมพันธ์กันอย่างไร"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — ค่าสหสัมพันธ์"),
        code(
            "corr = df[NUMERIC].corr()\n"
            "display(corr.round(3))\n"
            "print('หมายเหตุ: gross margin percentage ไม่ถูกใส่เพราะเป็นค่าคงที่ สหสัมพันธ์จะคำนวณไม่ได้')"
        ),
        markdown("## ขั้นที่ 2 — Heatmap"),
        code("from toolkit.charts import correlation_heatmap\n\ncorrelation_heatmap(corr)"),
        markdown("## ขั้นที่ 3 — คู่ที่แรงที่สุด"),
        code(
            "pairs = []\n"
            "for i, a in enumerate(NUMERIC):\n"
            "    for b in NUMERIC[i + 1 :]:\n"
            "        pairs.append({'pair': f'{a} x {b}', 'r': round(corr.loc[a, b], 3)})\n"
            "pairs = pd.DataFrame(pairs)\n"
            "pairs['abs_r'] = pairs['r'].abs()\n"
            "display(pairs.sort_values('abs_r', ascending=False).head(10))"
        ),
        markdown("## ขั้นที่ 4 — ตรวจสูตรการเงิน"),
        code(
            "print('Unit price x Quantity เท่ากับ cogs ทุกแถว:', bool((df['Unit price'] * df['Quantity'] - df['cogs']).abs().max() < 0.01))\n"
            "print('Tax 5% เท่ากับห้าเปอร์เซ็นต์ของ cogs:', bool((df['Tax 5%'] - 0.05 * df['cogs']).abs().max() < 0.01))\n"
            "print('Total เท่ากับ cogs บวก Tax 5%:', bool((df['Total'] - df['cogs'] - df['Tax 5%']).abs().max() < 0.01))\n"
            "print('gross income เท่ากับ Tax 5%:', bool((df['gross income'] - df['Tax 5%']).abs().max() < 0.01))"
        ),
        summary(
            "ห้าคอลัมน์การเงินสัมพันธ์กันเต็มหนึ่งเพราะคำนวณจากสูตรเดียวกัน ยอดขายผูกกับจำนวนชิ้นแรงกว่ากับราคาต่อหน่วย และคะแนนความพึงพอใจแทบไม่สัมพันธ์กับตัวเลขใด",
            "ตัวเลขการเงินทั้งชุดไม่ใช่ข้อมูลอิสระ จึงเลือกใช้ `Total` เป็นตัวแทนยอดขายเพียงตัวเดียว",
            "เปรียบเทียบข้ามกลุ่มใน 2.2.3 และตรวจค่าสุดโต่งใน 2.3.1",
        ),
    ]

    return cells


def part_2_2_3() -> list:
    cells = [
        markdown(
            "## 2.2.3 เปรียบเทียบข้ามกลุ่ม\n---------\n\n"
            "**เกณฑ์:** bar หรือ box แยกกลุ่มสำคัญ เช่น สาขา หมวดสินค้า หรือช่องทางชำระเงิน\n\n"
            "**คำถาม:** หมวดสินค้าและสาขาใดทำยอดขายได้สูงสุด"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — ยอดขายตามหมวดสินค้า"),
        code(
            "by_line = df.groupby('Product line', observed=True)['Total'].agg(['sum', 'mean', 'median', 'count'])\n"
            "display(by_line.round(2).sort_values('sum', ascending=False))"
        ),
        markdown("## ขั้นที่ 2 — ยอดขายตามสาขาและประเภทลูกค้า"),
        code(
            "for col in ['Branch', 'Customer type', 'Payment']:\n"
            "    print(col)\n"
            "    display(df.groupby(col, observed=True)['Total'].agg(['sum', 'mean', 'median', 'count']).round(2).sort_values('sum', ascending=False))"
        ),
        markdown("## ขั้นที่ 3 — กราฟแท่งเปรียบเทียบ"),
        code(
            "from toolkit.charts import mean_total_by_group\n\n"
            "mean_total_by_group(df, 'Product line')\n"
            "mean_total_by_group(df, 'Branch', color='#F08A00')"
        ),
        markdown("## ขั้นที่ 4 — กราฟกล่องแยกประเภทลูกค้า"),
        code("from toolkit.charts import total_by_group_boxplot\n\ntotal_by_group_boxplot(df, 'Customer type')"),
        summary(
            "หมวดสินค้าทำยอดรวมต่างกันแต่ค่าเฉลี่ยต่อใบเสร็จใกล้กันมาก สาขาก็ให้ยอดรวมใกล้กัน",
            "ยอดรวมต่างเพราะจำนวนใบเสร็จ ไม่ใช่เพราะลูกค้าจ่ายมากกว่าต่อครั้ง — ตัวขับจริงคือจำนวนครั้งที่ขายได้",
            "ดูปฏิสัมพันธ์ใน 2.2.4 และผลของค่าสุดโต่งใน 2.3.1",
        ),
    ]

    return cells


def part_2_2_4() -> list:
    cells = [
        markdown(
            "## 2.2.4 ปฏิสัมพันธ์และการแบ่งชั้น\n---------\n\n"
            "**เกณฑ์:** facet หรือการแบ่งชั้นที่ตอบโจทย์ เช่น หมวดสินค้าคูณเพศ\n\n"
            "**คำถาม:** ยอดขายเฉลี่ยของแต่ละหมวดสินค้าต่างกันตามเพศหรือไม่"
        ),
        code(HEADER + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — ตารางยอดขายเฉลี่ยสองมิติ"),
        code(
            "pivot = df.pivot_table(index='Product line', columns='Gender', values='Total', aggfunc='mean', observed=True)\n"
            "display(pivot.round(2))\n"
            "print('หน่วย: ยอดขายเฉลี่ยต่อใบเสร็จ (หน่วยเงินตามต้นทาง)')"
        ),
        markdown("## ขั้นที่ 2 — Heatmap สองมิติ"),
        code("from toolkit.charts import product_line_gender_heatmap\n\nproduct_line_gender_heatmap(df)"),
        markdown("## ขั้นที่ 3 — ตารางจำนวนสองมิติ"),
        code(
            "counts = pd.crosstab(df['Product line'], df['Gender'])\n"
            "display(counts)\n"
            "print('หน่วย: จำนวนใบเสร็จ')"
        ),
        markdown("## ขั้นที่ 4 — ตรวจว่าผลต่างใหญ่กว่าความแกว่งตามธรรมชาติไหม"),
        code(
            "spread = pivot.max(axis=1) - pivot.min(axis=1)\n"
            "print('ส่วนต่างระหว่างเพศในแต่ละหมวด:')\n"
            "print(spread.round(2).to_string())\n"
            "print('ส่วนเบี่ยงเบนมาตรฐานของ Total ทั้งชุด:', round(df['Total'].std(), 2))\n"
            "print('ส่วนต่างเฉลี่ยระหว่างเพศ:', round(spread.mean(), 2))"
        ),
        summary(
            "ยอดขายเฉลี่ยระหว่างเพศในแต่ละหมวดต่างกันเล็กน้อยเมื่อเทียบกับความแกว่งของยอดขายทั้งชุด",
            "เพศไม่ใช่ตัวแบ่งกลุ่มที่ทำให้ยอดขายต่อใบเสร็จต่างกันอย่างมีนัยสำคัญในชุดข้อมูลนี้",
            "ตรวจค่าสุดโต่งใน 2.3.1 และสรุป Insight ใน 2.4.1",
        ),
    ]

    return cells


def part_2_3_1() -> list:
    cells = [
        markdown(
            "## 2.3.1 ตรวจจับ Outliers\n---------\n\n"
            "**เกณฑ์:** เกณฑ์ชัดเจน เช่น IQR หรือ Z-score พร้อมชี้ตัวแปรที่กระทบ\n\n"
            "**คำถาม:** ตัวแปรตัวเลขใดมีค่าผิดปกติ และจับได้กี่ค่า"
        ),
        code(CLEAN + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — เกณฑ์ IQR 1.5 เท่าของช่วงควอร์ไทล์"),
        code(
            "from pipeline import outlier_summary\n\n"
            "display(outlier_summary(clean))"
        ),
        markdown("## ขั้นที่ 2 — ยืนยันด้วย Z-score ที่ 3 สิกมา"),
        code(
            "z = (clean[NUMERIC] - clean[NUMERIC].mean()) / clean[NUMERIC].std()\n"
            "print('ค่าที่ |Z| > 3 ต่อคอลัมน์:')\n"
            "print((z.abs() > 3).sum().to_string())"
        ),
        markdown("## ขั้นที่ 3 — ตัวอย่างค่าที่มากที่สุด"),
        code(
            "cols = ['Invoice ID', 'Product line', 'Quantity', 'Unit price', 'Total', 'Rating']\n"
            "display(clean.loc[clean['Total'].nlargest(5).index, cols])"
        ),
        markdown("## ขั้นที่ 4 — ภาพจำนวนค่าที่ตกเกณฑ์"),
        code(
            "from toolkit.charts import outlier_count_bar\n\n"
            "outlier_count_bar(outlier_summary(clean))"
        ),
        summary(
            "เกณฑ์ IQR จับค่าผิดปกติได้ที่คอลัมน์การเงินที่คำนวณจากสูตรเดียวกัน ซึ่งขยับพร้อมกันทั้งชุด "
            "ส่วนราคาต่อหน่วย จำนวนชิ้น และคะแนนไม่มีค่าใดตกเกณฑ์",
            "ค่าที่ตกเกณฑ์คือใบเสร็จยอดใหญ่ ไม่ใช่ค่าที่เป็นไปไม่ได้ จึงยังเป็นข้อมูลจริงที่ต้องรายงาน",
            "ดูการขาดหายใน 2.3.2 และผลของการเก็บไว้ใน 2.3.3",
        ),
    ]

    return cells


def part_2_3_2() -> list:
    cells = [
        markdown(
            "## 2.3.2 รูปแบบการขาดหาย\n---------\n\n"
            "**เกณฑ์:** สัดส่วนค่าที่ขาดต่อคอลัมน์ พร้อมภาพแสดงการขาดร่วมกัน\n\n"
            "**คำถาม:** คอลัมน์ใดมีค่าที่ใช้ไม่ได้ และขาดพร้อมกันหรือไม่\n\n"
            "ชุดข้อมูลนี้ผ่านการตรวจแล้วว่าไม่มีค่า NaN เลย เซลล์ด้านล่างจึงวัดเป็นตัวเลขจริง "
            "และเพิ่มแผนที่ธงค่าที่เป็นไปไม่ได้เพื่อยืนยันผล"
        ),
        code(CLEAN + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — ตรวจ NaN ต่อคอลัมน์"),
        code(
            "from pipeline import missing_summary\n\n"
            "miss = missing_summary(clean)\n"
            "display(miss)\n"
            "print('ช่องที่ขาดหายทั้งหมด:', int(clean.isna().sum().sum()))"
        ),
        markdown("## ขั้นที่ 2 — ภาพสัดส่วนค่าที่ขาด"),
        code("from toolkit.charts import missing_share_bar\n\nmissing_share_bar(clean)"),
        markdown("## ขั้นที่ 3 — แผนที่ธงค่าที่เป็นไปไม่ได้"),
        code(
            "print('แถวที่ติดธง:', int(clean['issue_flag'].sum()), 'จาก', len(clean), 'แถว')\n"
            "print('ช่องที่ติดธงรวม:', int(clean['issue_count'].sum()))"
        ),
        code("from toolkit.charts import issue_flag_map\n\nissue_flag_map(clean)"),
        markdown("## ขั้นที่ 4 — ขาดพร้อมกันหรือไม่"),
        code(
            "per_row = clean.isna().sum(axis=1)\n"
            "print('แถวที่ไม่มีค่าขาด:', int((per_row == 0).sum()))\n"
            "print('แถวที่ขาดหนึ่งช่อง:', int((per_row == 1).sum()))\n"
            "print('แถวที่ขาดมากกว่าหนึ่งช่อง:', int((per_row > 1).sum()))"
        ),
        summary(
            "ไม่มีค่าที่ขาดหายในคอลัมน์ใดเลย แผนที่ธงก็ว่างทั้งแผ่น แปลว่าไม่มีค่าที่เป็นไปไม่ได้หลงเหลือ",
            "ปัญหาคุณภาพข้อมูลของชุดนี้ไม่ใช่การขาดหาย แต่เป็นค่าสุดโต่งที่ยังต้องอธิบาย",
            "เลือกวิธีจัดการและวัดผลกระทบใน 2.3.3",
        ),
    ]

    return cells


def part_2_3_3() -> list:
    cells = [
        markdown(
            "## 2.3.3 วิธีจัดการและผลกระทบ\n---------\n\n"
            "**เกณฑ์:** ระบุวิธีจัดการค่าที่ใช้ไม่ได้และค่าผิดปกติ พร้อมผลกระทบที่เกิดขึ้น\n\n"
            "**คำถาม:** วิธีใดเหมาะกับคอลัมน์ใด และสถิติเปลี่ยนไปแค่ไหน"
        ),
        code(CLEAN + "\n" + PLOT),
        markdown("## ขั้นที่ 1 — กลยุทธ์ต่อคอลัมน์"),
        code(
            "plan = pd.DataFrame(\n"
            "    [\n"
            "        {'column': 'Invoice ID', 'strategy': 'คงคีย์ไว้', 'reason': 'ใช้เป็นตัวจำแนกแถวและตรวจย้อนต้นทาง'},\n"
            "        {'column': 'Date, Time', 'strategy': 'แปลงชนิดและคงค่าเดิม', 'reason': 'ใช้วิเคราะห์แนวโน้มและชั่วโมงขาย'},\n"
            "        {'column': 'Branch, City, Product line', 'strategy': 'คงไว้และใช้เป็นกลุ่มเปรียบเทียบ', 'reason': 'โดเมนครบและสะกดตรงมาตรฐาน'},\n"
            "        {'column': 'Unit price, Quantity, Total', 'strategy': 'คงค่าที่ตกเกณฑ์ IQR ไว้', 'reason': 'เป็นยอดขายจริง ไม่ใช่ค่าที่บันทึกผิด'},\n"
            "        {'column': 'Tax 5%, cogs, gross income', 'strategy': 'ใช้เป็นหลักฐานตรวจสูตร ไม่ใช้วิเคราะห์ซ้ำ', 'reason': 'เป็นสัดส่วนคงที่ของ Total'},\n"
            "        {'column': 'gross margin percentage', 'strategy': 'คงไว้แต่ไม่ใช้วิเคราะห์', 'reason': 'ค่าคงที่ทุกแถว'},\n"
            "        {'column': 'Rating', 'strategy': 'คงไว้ทั้งหมด', 'reason': 'คะแนนต่ำคือเสียงลูกค้าจริง'},\n"
            "    ]\n"
            ")\n"
            "display(plan)"
        ),
        markdown("## ขั้นที่ 2 — ผลกระทบจากการเก็บค่าที่ตกเกณฑ์ไว้"),
        code(
            "from pipeline import iqr_bounds\n\n"
            "low, high = iqr_bounds(clean['Total'])\n"
            "keep = clean['Total'].between(low, high)\n"
            "print('ขอบเขต IQR:', round(low, 2), 'ถึง', round(high, 2))\n"
            "print('แถวที่อยู่ในขอบเขต:', int(keep.sum()), 'แถวที่ตกเกณฑ์:', int((~keep).sum()))\n"
            "print('ยอดขายเฉลี่ยเมื่อเก็บทั้งหมด:', round(clean['Total'].mean(), 2))\n"
            "print('ยอดขายเฉลี่ยเมื่อตัดค่าที่ตกเกณฑ์:', round(clean.loc[keep, 'Total'].mean(), 2))\n"
            "print('ยอดขายรวมเมื่อเก็บทั้งหมด:', round(clean['Total'].sum(), 2))\n"
            "print('ยอดขายรวมเมื่อตัดค่าที่ตกเกณฑ์:', round(clean.loc[keep, 'Total'].sum(), 2))\n"
            "print('ค่ากลางที่ทนต่อค่าสุดโต่ง:', round(clean['Total'].median(), 2))"
        ),
        markdown("## ขั้นที่ 3 — ผลกระทบถ้าเลือกใช้ค่ากลางแทนค่าเฉลี่ย"),
        code(
            "gap = clean['Total'].mean() - clean['Total'].median()\n"
            "share = gap / clean['Total'].median() * 100\n"
            "print('ค่าเฉลี่ยสูงกว่าค่ากลาง:', round(gap, 2), 'หน่วย')\n"
            "print('คิดเป็น:', round(share, 2), 'เปอร์เซ็นต์ของค่ากลาง')\n"
            "print('จำนวนแถวที่ติดธง:', int(clean['issue_flag'].sum()))"
        ),
        summary(
            "กลยุทธ์แยกตามบทบาทของคอลัมน์ และเลือกเก็บค่าที่ตกเกณฑ์ไว้เพราะเป็นยอดขายจริง",
            "การตัดค่าที่ตกเกณฑ์ออกจะทำให้ยอดขายรวมต่ำกว่าความจริง ส่วนการเก็บไว้ทำให้ค่าเฉลี่ยสูงกว่าค่ากลางตามธรรมชาติของข้อมูล",
            "บันทึกผลลัพธ์และสรุป Insight ใน 2.4.1 พร้อมหลักฐานใน 2.4.2",
        ),
    ]

    return cells


def part_2_4_1() -> list:
    cells = [
        markdown(
            "## 2.4.1 สรุป Insight\n---------\n\n"
            "**เกณฑ์:** สรุป 3 ถึง 5 ข้อที่ตอบโจทย์ และบอกว่าทำอะไรต่อ\n\n"
            "**คำถาม:** ข้อมูลชุดนี้บอกอะไรเรา และควรลงมือทำอะไร"
        ),
        code(CLEAN),
        markdown("## ขั้นที่ 1 — ตัวเลขที่ใช้อ้างใน Insight"),
        code(
            "total = clean['Total'].sum()\n"
            "avg = clean['Total'].mean()\n"
            "med = clean['Total'].median()\n"
            "top_line = clean.groupby('Product line', observed=True)['Total'].sum().idxmax()\n"
            "low_line = clean.groupby('Product line', observed=True)['Total'].sum().idxmin()\n"
            "top_hour = clean.groupby(clean['Time'].str.slice(0, 2).astype(int), observed=True)['Total'].sum().idxmax()\n"
            "top_pay = clean['Payment'].value_counts().idxmax()\n"
            "member_share = (clean['Customer type'] == 'Member').mean() * 100\n"
            "corr_qty = clean['Total'].corr(clean['Quantity'])\n"
            "print('ยอดขายรวม:', round(total, 2))\n"
            "print('ยอดขายเฉลี่ยต่อใบเสร็จ:', round(avg, 2), 'ค่ากลาง:', round(med, 2))\n"
            "print('หมวดที่ทำยอดรวมสูงสุด:', top_line, 'ต่ำสุด:', low_line)\n"
            "print('ชั่วโมงที่ทำยอดรวมสูงสุด:', int(top_hour))\n"
            "print('วิธีชำระเงินที่ใช้มากที่สุด:', top_pay)\n"
            "print('สัดส่วนลูกค้าสมาชิก:', round(member_share, 2), 'เปอร์เซ็นต์')\n"
            "print('ความสัมพันธ์จำนวนชิ้นกับยอดขาย:', round(corr_qty, 3))"
        ),
        markdown(
            "## ข้อ 1 — จำนวนชิ้นคือตัวขับยอดขายหลัก\n\n"
            "**What** ยอดขายต่อใบเสร็จสัมพันธ์กับจำนวนชิ้นแรงกว่ากับราคาต่อหน่วย\n"
            "**So What** ใบเสร็จที่ทำยอดสูงเกิดจากลูกค้าซื้อหลายชิ้น ไม่ใช่จากสินค้าแพงชิ้นเดียว\n"
            "**Now What** ทำโปรโมชันเพิ่มจำนวนชิ้นต่อใบเสร็จ เช่น ซื้อครบแล้วลด"
        ),
        markdown(
            "## ข้อ 2 — ยอดขายรวมต่างกันเพราะจำนวนครั้ง ไม่ใช่ยอดต่อครั้ง\n\n"
            "**What** ค่าเฉลี่ยต่อใบเสร็จของทุกหมวดสินค้าและทุกสาขาใกล้กันมาก แต่ยอดรวมต่างกัน\n"
            "**So What** หมวดที่ทำยอดรวมสูงสุดชนะเพราะมีคนซื้อบ่อยกว่า ไม่ได้ขายแพงกว่า\n"
            "**Now What** วางสินค้าหมวดที่ทำยอดรวมสูงสุดไว้จุดที่คนเดินผ่านบ่อย เพื่อเพิ่มจำนวนครั้ง"
        ),
        markdown(
            "## ข้อ 3 — ยอดขายไม่ได้กระจายเท่ากันทั้งวัน\n\n"
            "**What** ยอดขายรวมสูงสุดอยู่ที่ช่วงบ่ายและช่วงหนึ่งทุ่ม ส่วนชั่วโมงสุดท้ายของวันทำได้ต่ำสุด\n"
            "**So What** กำลังคนและสต็อกต้องพร้อมก่อนช่วงที่คนซื้อมาก ไม่ใช่กระจายเท่ากันทั้งวัน\n"
            "**Now What** จัดกะพนักงานและเติมสต็อกให้เสร็จก่อนช่วงบ่ายและช่วงเย็นทุกวัน"
        ),
        markdown(
            "## ข้อ 4 — ลูกค้าสมาชิกคือครึ่งหนึ่งของยอด\n\n"
            "**What** ลูกค้าสมาชิกมีสัดส่วนใกล้ครึ่งหนึ่งของใบเสร็จทั้งหมด และมียอดเฉลี่ยต่อใบเสร็จสูงกว่าลูกค้าทั่วไปเล็กน้อย\n"
            "**So What** ฐานสมาชิกคือกลุ่มที่รักษาไว้แล้วได้ผลตอบแทนสูงกว่าการหาลูกค้าใหม่\n"
            "**Now What** ทำโปรโมชันเฉพาะสมาชิกเพื่อดึงความถี่ในการซื้อ"
        ),
        markdown(
            "## ข้อ 5 — คะแนนความพึงพอใจไม่ได้ผูกกับยอดซื้อ\n\n"
            "**What** คะแนนความพึงพอใจแทบไม่สัมพันธ์กับตัวเลขการเงินใดเลย\n"
            "**So What** ลูกค้าที่จ่ายมากไม่ได้พอใจมากกว่า ปัญหาบริการจึงไม่ได้แก้ด้วยการขายเพิ่ม\n"
            "**Now What** เก็บคะแนนคู่กับความคิดเห็นเป็นข้อความ เพื่อหาสาเหตุที่ตัวเลขบอกไม่ได้"
        ),
        summary(
            "ได้ห้าข้อที่ตอบโจทย์ทั้งเรื่องจำนวนชิ้น หมวดสินค้า ช่วงเวลา สมาชิก และคะแนนความพึงพอใจ",
            "แต่ละข้อมีทิศทางที่ลงมือได้ทันทีและไม่ต้องรอข้อมูลเพิ่ม",
            "ดูหลักฐานตัวเลขและข้อจำกัดใน 2.4.2",
        ),
    ]

    return cells


def part_2_4_2() -> list:
    cells = [
        markdown(
            "## 2.4.2 หลักฐานตัวเลขและข้อจำกัด\n---------\n\n"
            "**เกณฑ์:** อ้างตัวเลข เช่น mean±std, rate, เปอร์เซ็นต์ที่เปลี่ยน พร้อมข้อจำกัดอย่างน้อยหนึ่งข้อ\n\n"
            "**คำถาม:** ตัวเลขแต่ละข้อมีหลักฐานอะไร และเราต้องระวังอะไร"
        ),
        code(CLEAN),
        markdown("## ขั้นที่ 1 — หลักฐานหลัก"),
        code(
            "s = clean['Total'].dropna()\n"
            "daily = clean.groupby(clean['Date'].dt.date, observed=True)['Total'].sum()\n"
            "line_share = clean.groupby('Product line', observed=True)['Total'].sum()\n"
            "print(f'ยอดขายต่อใบเสร็จ: {s.mean():.2f} ± {s.std():.2f} หน่วยเงินตามต้นทาง')\n"
            "print(f'ค่ากลาง: {s.median():.2f} · พับที่เก้าสิบห้า: {s.quantile(0.95):.2f}')\n"
            "print(f'สัดส่วนยอดรวมของหมวดสูงสุด: {line_share.max() / line_share.sum() * 100:.2f} เปอร์เซ็นต์')\n"
            "print(f'ยอดขายรายวันเฉลี่ย: {daily.mean():.2f} · ส่วนเบี่ยงเบน: {daily.std():.2f}')\n"
            "print(f'ความสัมพันธ์จำนวนชิ้นกับยอดขาย: {clean[\"Total\"].corr(clean[\"Quantity\"]):.3f}')\n"
            "print(f'จำนวนแถวที่ใช้คำนวณ: {len(clean)}')"
        ),
        markdown("## ขั้นที่ 2 — หลักฐานคุณภาพข้อมูล"),
        code(
            "print('ค่าว่างรวม:', int(clean.isna().sum().sum()))\n"
            "print('แถวที่ติดธง:', int(clean['issue_flag'].sum()))\n"
            "print('ช่วงข้อมูล:', clean['Date'].min().date(), 'ถึง', clean['Date'].max().date())\n"
            "print('จำนวนวันที่มีการขาย:', clean['Date'].dt.date.nunique())\n"
            "print('จำนวนหมวดสินค้า:', clean['Product line'].nunique())"
        ),
        markdown(
            "## ข้อจำกัด\n\n"
            "1. ข้อมูลครอบคลุมเพียงไตรมาสแรกของปีเดียว จึงสรุปเรื่องฤดูกาลทั้งปีไม่ได้\n"
            "2. ต้นทางไม่ระบุสกุลเงิน ตัวเลขเงินจึงเทียบได้เฉพาะภายในชุดนี้\n"
            "3. ไม่มีข้อมูลต้นทุนจริงนอกจากคอลัมน์ที่คำนวณจากสูตร จึงประเมินกำไรจริงไม่ได้\n"
            "4. ไม่มีข้อมูลสินค้ารายตัวและจำนวนสต็อก จึงบอกไม่ได้ว่าสินค้าใดขาดหรือเหลือ\n"
            "5. ค่าที่ตกเกณฑ์ IQR ยังอยู่ในชุดข้อมูลตามการตัดสินใจใน 1.2.2 ค่าเฉลี่ยจึงสูงกว่าค่ากลาง"
        ),
        summary(
            "ทุกข้อใน 2.4.1 มีตัวเลขรองรับทั้งค่ากลาง ค่าการกระจาย และสัดส่วน",
            "ตัวเลขที่อ้างมาจากชุดข้อมูลเดียวกันผ่านฟังก์ชันเดียวกัน จึงเทียบกันได้",
            "ส่งต่อให้หมวด 3 เขียนรายงานและกราฟจากตัวเลขชุดนี้",
        ),
    ]

    return cells


ANCHORS = [
    ("2-1-1", "2.1.1 ภาพรวมชุดข้อมูล"),
    ("2-1-2", "2.1.2 สถิติสรุปตัวเลข"),
    ("2-1-3", "2.1.3 การกระจายของตัวแปร"),
    ("2-1-4", "2.1.4 สมดุลคลาสและสัดส่วนหมวด"),
    ("2-2-1", "2.2.1 แนวโน้มตามเวลา"),
    ("2-2-2", "2.2.2 ความสัมพันธ์เชิงตัวเลข"),
    ("2-2-3", "2.2.3 เปรียบเทียบข้ามกลุ่ม"),
    ("2-2-4", "2.2.4 ปฏิสัมพันธ์และการแบ่งชั้น"),
    ("2-3-1", "2.3.1 ตรวจจับ Outliers"),
    ("2-3-2", "2.3.2 รูปแบบการขาดหาย"),
    ("2-3-3", "2.3.3 วิธีจัดการและผลกระทบ"),
    ("2-4-1", "2.4.1 สรุป Insight"),
    ("2-4-2", "2.4.2 หลักฐานตัวเลขและข้อจำกัด"),
]

PARTS = [
    part_2_1_1,
    part_2_1_2,
    part_2_1_3,
    part_2_1_4,
    part_2_2_1,
    part_2_2_2,
    part_2_2_3,
    part_2_2_4,
    part_2_3_1,
    part_2_3_2,
    part_2_3_3,
    part_2_4_1,
    part_2_4_2,
]

TOC = "\n".join(f"{i}. [{title}](#{aid})" for i, (aid, title) in enumerate(ANCHORS, start=1))


def anchor(anchor_id: str) -> dict:
    return markdown(f'<a id="{anchor_id}"></a>')


def build_2() -> None:
    cells = [
        markdown(
            "# 2. การสำรวจข้อมูล\n\n"
            "**เกณฑ์รวม 18 คะแนน** ทุกข้อคำนวณจากชุดข้อมูล `supermarket_sales` ผ่านฟังก์ชัน "
            "`load_clean` ชุดเดียวกัน จึงมั่นใจได้ว่าตัวเลขตรงกันทุกกราฟและทุกตาราง\n\n"
            "**สารบัญ**\n\n" + TOC
        ),
        code(BOOT),
    ]

    for (anchor_id, _), part in zip(ANCHORS, PARTS):
        cells.append(anchor(anchor_id))
        cells.extend(part())

    write_notebook("2", cells)
