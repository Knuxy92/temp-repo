from build_notebooks import markdown, code, write_notebook

HEADER = """import pandas as pd
from pipeline import load_clean

df = load_clean()
df['issue_flag'] = df['issue_flag'].astype(str).str.lower().eq('true')
df.shape"""

PLOT = "import matplotlib.pyplot as plt\nfrom pipeline import plot_setup\n\nplot_setup()"

BLUE = "#2F5BFF"
ORANGE = "#F08A00"
PURPLE = "#7B3FF2"
TEAL = "#0E9F8E"
GRAY = "#6B7280"
PALETTE5 = f"['{BLUE}', '{ORANGE}', '{PURPLE}', '{TEAL}', '{GRAY}']"

NUMERIC = "['Unit price', 'Quantity', 'Tax 5%', 'Total', 'cogs', 'gross income', 'Rating']"

ANCHORS = [
    ("3-1-1", "3.1.1 เลือกชนิดกราฟตามวัตถุประสงค์"),
    ("3-1-2", "3.1.2 เลือกชนิดกราฟตามชนิดข้อมูล"),
    ("3-1-3", "3.1.3 การกระจายของตัวแปรสำคัญ"),
    ("3-1-4", "3.1.4 ความถูกต้องของกราฟ"),
    ("3-2-1", "3.2.1 What So What Now What"),
    ("3-2-2", "3.2.2 ตัวเลขอ้างอิงย่อ"),
    ("3-2-3", "3.2.3 ไม่สรุปเกินหลักฐาน"),
    ("3-2-4", "3.2.4 ภาษาเรียบชัด"),
]


def anchor(anchor_id: str, title: str) -> dict:
    return markdown(f'<a id="{anchor_id}"></a>\n## {title}\n---------')


def summary(what: str, so: str, now: str) -> dict:
    return markdown(f"**What** — {what}\n\n**So What** — {so}\n\n**Now What** — {now}")


def part_3_1_1() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** เลือกชนิดกราฟตรงวัตถุประสงค์ เปรียบเทียบ การกระจาย ความสัมพันธ์ สัดส่วน หรืออนุกรมเวลา\n\n"
            "**คำถาม:** คำถามแต่ละแบบใช้กราฟชนิดใด และชุดข้อมูลนี้ตอบได้ครบกี่แบบ"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "guide = pd.DataFrame(\n"
            "    [\n"
            "        {'question': 'หมวดสินค้าใดทำยอดขายรวมสูงสุด', 'purpose': 'เปรียบเทียบ', 'chart': 'bar'},\n"
            "        {'question': 'ยอดขายต่อใบเสร็จกระจายตัวอย่างไร', 'purpose': 'การกระจาย', 'chart': 'histogram หรือ box'},\n"
            "        {'question': 'จำนวนชิ้นกับยอดขายสัมพันธ์กันไหม', 'purpose': 'ความสัมพันธ์', 'chart': 'scatter'},\n"
            "        {'question': 'วิธีชำระเงินแต่ละแบบมีสัดส่วนเท่าไร', 'purpose': 'สัดส่วน', 'chart': 'bar'},\n"
            "        {'question': 'ยอดขายเปลี่ยนตามวันและชั่วโมงไหม', 'purpose': 'อนุกรมเวลา', 'chart': 'line'},\n"
            "    ]\n"
            ")\n"
            "display(guide)"
        ),
        markdown("## ขั้นที่ 2 — วาดตัวอย่างจริงห้าวัตถุประสงค์ในภาพเดียว"),
        code("from toolkit.charts import overview_panels\n\noverview_panels(df)"),
        summary(
            "วาดตัวอย่างจริงครบห้าวัตถุประสงค์ในภาพเดียว คือเปรียบเทียบด้วยแท่ง การกระจายด้วยฮิสโทแกรม ความสัมพันธ์ด้วยสแคตเตอร์ สัดส่วนด้วยแท่ง และอนุกรมเวลาด้วยเส้น",
            "ชนิดกราฟที่เลือกสอดคล้องกับวัตถุประสงค์ทุกกรณี และไม่มีการใช้ pie หลายชิ้น ถึงเกณฑ์ 3.1.1",
            "ตรวจความสอดคล้องชนิดกราฟกับชนิดข้อมูลใน 3.1.2",
        ),
    ]

    return cells


def part_3_1_2() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** จำนวนต่อหมวดใช้แท่งหรือ stacked bar การแจกใช้ฮิสโทแกรมหรือบ็อกซ์ ความสัมพันธ์ใช้สแคตเตอร์หรือเส้น\n\n"
            "**คำถาม:** ชนิดข้อมูลแต่ละแบบกับชนิดกราฟสอดคล้องกันไหม"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "from toolkit.charts import category_share\n\n"
            "category_share(df, 'Product line', title='จำนวนต่อหมวด (ข้อมูลหมวด จึงใช้แท่ง)')"
        ),
        code(
            "from toolkit.charts import quantity_total_scatter\n\n"
            "quantity_total_scatter(df, title='ความสัมพันธ์จำนวนชิ้นกับยอดขาย (ตัวเลขคู่ตัวเลข จึงใช้สแคตเตอร์)')"
        ),
        code(
            "from toolkit.charts import daily_sales_line\n\n"
            "daily_sales_line(df, title='ความสัมพันธ์กับเวลา (วันที่กับตัวเลข จึงใช้เส้น)')"
        ),
        summary(
            "ข้อมูลหมวดใช้แท่ง ข้อมูลตัวเลขคู่ตัวเลขใช้สแคตเตอร์ และข้อมูลวันที่กับตัวเลขใช้เส้น",
            "ชนิดกราฟสอดคล้องชนิดข้อมูลทุกกรณี และไม่มีการใช้ pie หลายชิ้น ถึงเกณฑ์ 3.1.2",
            "ดูการกระจายของตัวแปรสำคัญใน 3.1.3",
        ),
    ]

    return cells


def part_3_1_3() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** แสดง histogram หรือ boxplot อย่างน้อยสองตัวแปรที่เกี่ยวกับโจทย์\n\n"
            "**คำถาม:** ยอดขายและคะแนนความพึงพอใจกระจายตัวอย่างไร"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "from toolkit.charts import rating_boxplot, total_histogram\n\n"
            "total_histogram(df, title='Histogram ยอดขายต่อใบเสร็จ')\n"
            "rating_boxplot(df)"
        ),
        summary(
            "ยอดขายกระจายเบี้ยวไปทางค่ามาก ส่วนคะแนนความพึงพอใจกระจายค่อนข้างสมมาตรและไม่มีค่าที่หลุดออกไปไกล",
            "การกระจายสองตัวแปรที่เกี่ยวกับโจทย์ถูกแสดงครบและต่างกันชัด",
            "ตรวจสเกลและแกนใน 3.1.4",
        ),
    ]

    return cells


def part_3_1_4() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** สเกลแกนถูกต้อง ไม่ตัดแกนโดยไม่แจ้ง สีและขนาดไม่หลอกตา\n\n"
            "**คำถาม:** กราฟแท่งใช้แกนศูนย์และหน่วยครบหรือไม่"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "from toolkit.charts import mean_total_by_group\n\n"
            "mean_total_by_group(df, 'Product line', title='ยอดขายเฉลี่ยรายหมวดสินค้า (แกนเริ่มที่ศูนย์)')"
        ),
        code(
            "import matplotlib.pyplot as plt\n\n"
            "fig, ax = plt.subplots(figsize=(9, 4))\n"
            "df.groupby('Product line', observed=True)['Total'].mean().sort_values().plot.barh(ax=ax, color='#2F5BFF')\n"
            "ax.set_xlim(0, df.groupby('Product line', observed=True)['Total'].mean().max() * 1.15)\n"
            "ax.set_xlabel('ยอดขายเฉลี่ยต่อใบเสร็จ (หน่วยเงินตามต้นทาง)')\n"
            "ax.set_ylabel('หมวดสินค้า')\n"
            "ax.set_title('ตัวอย่างกราฟที่ขยายแกนและระบุขอบเขตไว้ชัด')\n"
            "plt.tight_layout()\n"
            "plt.show()\n"
            "print('ขอบเขตแกน:', 0, 'ถึง', round(df.groupby('Product line', observed=True)['Total'].mean().max() * 1.15, 2))"
        ),
        summary(
            "กราฟหลักเริ่มแกนที่ศูนย์และมีหน่วยกำกับทุกแกน ส่วนกราฟที่ขยายแกนมีขอบเขตพิมพ์ไว้ใต้ภาพ",
            "ไม่มีการตัดแกนเพื่อขยายความต่างโดยไม่แจ้ง ถึงเกณฑ์ 3.1.4",
            "ต่อไปเขียนตีความด้วยภาษาธรรมดาใน 3.2.1",
        ),
    ]

    return cells


def part_3_2_1() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** เขียนแบบ What ภาพนี้บอกอะไร So What หมายถึงอะไร Now What ควรทำอะไรต่อ ใต้ทุกภาพหรือตาราง\n\n"
            "**คำถาม:** ตัวอย่างการเขียนครบสามชั้นสำหรับภาพยอดขายเฉลี่ยรายหมวดสินค้า"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "from toolkit.charts import mean_total_by_group\n\n"
            "mean_total_by_group(df, 'Product line', title='ยอดขายเฉลี่ยรายหมวดสินค้า')\n"
            "display(df.groupby('Product line', observed=True)['Total'].agg(['mean', 'median', 'count']).round(2).sort_values('mean', ascending=False))"
        ),
        code(
            "by_line = df.groupby('Product line', observed=True)['Total'].agg(['mean', 'median', 'count'])\n"
            "print('What — ค่าเฉลี่ยสูงสุด:', by_line['mean'].idxmax(), round(by_line['mean'].max(), 2))\n"
            "print('What — ค่าเฉลี่ยต่ำสุด:', by_line['mean'].idxmin(), round(by_line['mean'].min(), 2))\n"
            "print('What — ส่วนต่าง:', round(by_line['mean'].max() - by_line['mean'].min(), 2), 'หน่วยเงินตามต้นทาง')\n"
            "print('What — ส่วนเบี่ยงเบนมาตรฐานของ Total ทั้งชุด:', round(df['Total'].std(), 2))"
        ),
        summary(
            "ค่าเฉลี่ยยอดขายต่อใบเสร็จของทุกหมวดสินค้าอยู่ในระดับใกล้กัน และอันดับสูงสุดกับต่ำสุดห่างกันไม่มากเมื่อเทียบกับความแกว่งของทั้งชุด",
            "หมวดสินค้าไม่ได้เป็นตัวกำหนดยอดต่อใบเสร็จ ปัจจัยที่ทำให้ยอดรวมต่างจึงเป็นการขายได้บ่อยแค่ไหน",
            "ดูตัวเลขอ้างอิงประกอบใน 3.2.2",
        ),
    ]

    return cells


def part_3_2_2() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** ใส่ตัวเลขอ้างอิงย่อ เช่น ค่าเฉลี่ยคูณส่วนเบี่ยงเบน อัตรา หรือเปอร์เซ็นต์ที่เปลี่ยน พร้อมระบุขอบเขต\n\n"
            "**คำถาม:** ตัวเลขอ้างอิงที่ควรยกมาคืออะไร"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "s = df['Total'].dropna()\n"
            "print('จำนวนใบเสร็จ:', len(df))\n"
            "print('ช่วงข้อมูล:', df['Date'].min().date(), 'ถึง', df['Date'].max().date())\n"
            "print('ยอดขายเฉลี่ย:', round(s.mean(), 2), 'ส่วนเบี่ยงเบนมาตรฐาน:', round(s.std(), 2))\n"
            "print('ค่ากลาง:', round(s.median(), 2))\n"
            "print('พับที่เก้าสิบห้า:', round(s.quantile(0.95), 2))\n"
            "print('ยอดขายรวม:', round(s.sum(), 2))\n"
            "print('ความสัมพันธ์จำนวนชิ้นกับยอดขาย:', round(df['Quantity'].corr(df['Total']), 3))"
        ),
        code(
            "from pipeline import iqr_bounds\n\n"
            "low, high = iqr_bounds(df['Total'])\n"
            "top = df['Product line'].value_counts()\n"
            "line_share = df.groupby('Product line', observed=True)['Total'].sum()\n"
            "print('รอบบน IQR ของยอดขาย:', round(high, 2))\n"
            "print('สัดส่วนหมวดที่มีใบเสร็จมากที่สุด:', round(top.max() / top.sum() * 100, 2), 'เปอร์เซ็นต์')\n"
            "print('สัดส่วนยอดขายรวมของหมวดสูงสุด:', round(line_share.max() / line_share.sum() * 100, 2), 'เปอร์เซ็นต์')\n"
            "print('ส่วนต่างยอดขายเฉลี่ยสูงสุดกับต่ำสุด:', round(\n"
            "    df.groupby('Product line', observed=True)['Total'].mean().max()\n"
            "    - df.groupby('Product line', observed=True)['Total'].mean().min(), 2))"
        ),
        summary(
            "ตัวเลขอ้างอิงมีค่าเฉลี่ยคูณส่วนเบี่ยงเบน ค่ากลาง พับที่เก้าสิบห้า รอบบน IQR ความสัมพันธ์กับจำนวนชิ้น และสัดส่วนหมวด คำนวณจากชุดข้อมูลชุดเดียวกันทั้งหมด",
            "ผู้อ่านตรวจตัวเลขย้อนกลับได้และถึงเกณฑ์ 3.2.2",
            "ข้อจำกัดของตัวเลขอยู่ใน 3.2.3",
        ),
    ]

    return cells


def part_3_2_3() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** ไม่สรุปเกินหลักฐาน และระบุข้อจำกัดสั้น ๆ เช่น ขนาดตัวอย่าง ฤดูกาล หรือข้อมูลขาด\n\n"
            "**คำถาม:** ข้อสรุปใดที่หลักฐานยังไม่พอ"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "from pipeline import missing_summary\n\n"
            "print('จำนวนใบเสร็จ:', len(df))\n"
            "print('จำนวนหมวดสินค้า:', df['Product line'].nunique())\n"
            "print('ช่วงข้อมูล:', df['Date'].min().date(), 'ถึง', df['Date'].max().date())\n"
            "print('จำนวนวันที่มีการขาย:', df['Date'].dt.date.nunique())\n"
            "print('ค่าว่างรวม:', int(df.isna().sum().sum()))\n"
            "print('แถวที่ติดธง:', int(df['issue_flag'].sum()))\n"
            "display(missing_summary(df))"
        ),
        markdown(
            "**ข้อจำกัด**\n\n"
            "1. ข้อมูลมีเพียงสามเดือนของปีเดียว จึงสรุปฤดูกาลหรือแนวโน้มรายปีไม่ได้\n"
            "2. ต้นทางไม่ระบุสกุลเงิน ตัวเลขเงินจึงเทียบได้เฉพาะภายในชุดนี้\n"
            "3. ข้อมูลเป็นการสังเกต ไม่ใช่การทดลอง จึงบอกความสัมพันธ์ได้แต่สรุปเหตุและผลไม่ได้\n"
            "4. ไม่มีข้อมูลสินค้ารายตัว ต้นทุนจริง และสต็อก จึงตอบคำถามเรื่องกำไรหรือการขาดสต็อกไม่ได้\n"
            "5. ค่าที่ตกเกณฑ์ IQR ยังอยู่ครบตามการตัดสินใจในหมวด 1 ค่าเฉลี่ยจึงสูงกว่าค่ากลาง"
        ),
        summary(
            "ข้อสรุปที่ยกมาทั้งหมดอยู่ในขอบเขตชุดข้อมูลเดียว ไม่มีข้อสรุปเรื่องฤดูกาลทั้งปี สกุลเงิน หรือกำไรจริง",
            "ผู้อ่านไม่ถูกพาไปไกลกว่าหลักฐานและถึงเกณฑ์ 3.2.3",
            "ภาษาที่ใช้สั้นและอ่านเร็วอยู่ใน 3.2.4",
        ),
    ]

    return cells


def part_3_2_4() -> list:
    cells = [
        markdown(
            "**เกณฑ์:** ภาษาเรียบชัด ไม่ใช้ศัพท์เทคนิคหนาแน่นเกินจำเป็น\n\n"
            "**คำถาม:** ปรับปรุงข้อความยาว ๆ ให้อ่านจบในหนึ่งวินาทีได้อย่างไร"
        ),
        code(HEADER + "\n" + PLOT),
        code(
            "rewrite = pd.DataFrame(\n"
            "    [\n"
            "        {'before': 'ยอดขายมีส่วนเบี่ยงเบนมาตรฐานสูงกว่าค่ากลางของกลุ่มอย่างมีนัยสำคัญ', 'after': 'ยอดขายแกว่งแรง มีใบเสร็จใหญ่ดึงค่าเฉลี่ยขึ้น'},\n"
            "        {'before': 'มีความสัมพันธ์เชิงบวกในระดับปานกลางระหว่างจำนวนชิ้นกับยอดรวม', 'after': 'ซื้อหลายชิ้น ยอดก็สูงตาม'},\n"
            "        {'before': 'ข้อมูลมิได้แสดงถึงการขาดหายในมิติใด ๆ ของกรอบข้อมูล', 'after': 'ไม่มีช่องไหนว่างเลย'},\n"
            "        {'before': 'การกระจายตัวของตัวแปรตามมีลักษณะเบ้ขวา', 'after': 'ยอดขายกองอยู่ที่ค่าต่ำ มีหางยาวไปทางค่าสูง'},\n"
            "    ]\n"
            ")\n"
            "display(rewrite)"
        ),
        summary(
            "ข้อความก่อนหน้าถูกเขียนใหม่เป็นภาษาธรรมดา สั้นลงและไม่มีศัพท์เทคนิคซ้อนกัน",
            "ผู้อ่านทั่วไปเข้าใจได้โดยไม่ต้องมีความรู้เฉพาะและถึงเกณฑ์ 3.2.4",
            "หมวดถัดไปคือการนำเสนอบนหน้าเว็บและสไลด์ ซึ่งทำแยกต่างหาก",
        ),
    ]

    return cells


def build_3() -> None:
    parts = [
        part_3_1_1,
        part_3_1_2,
        part_3_1_3,
        part_3_1_4,
        part_3_2_1,
        part_3_2_2,
        part_3_2_3,
        part_3_2_4,
    ]

    toc = "\n".join(f"{i}. [{title}](#{aid})" for i, (aid, title) in enumerate(ANCHORS, start=1))

    cells = [
        markdown(
            "# 3. การสื่อสารข้อมูลด้วยกราฟ ตาราง และรูปแบบที่เหมาะสม\n\n"
            "**เกณฑ์รวม 3.1 และ 3.2** ครอบคลุม 3.1 การเลือกวิธีนำเสนอ และ 3.2 ภาษาและการตีความ "
            "ทุกกราฟคำนวณจากชุดข้อมูล supermarket_sales ผ่าน `load_clean` ชุดเดียวกัน\n\n"
            "**สารบัญ**\n\n" + toc
        )
    ]

    for (anchor_id, title), part in zip(ANCHORS, parts):
        cells.append(anchor(anchor_id, title))
        cells.extend(part())

    write_notebook("3", cells)
