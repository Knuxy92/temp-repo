# แม่แบบงานวิเคราะห์ข้อมูลครบวงจร

โปรเจกต์นี้เป็นแม่แบบที่ใช้ทำงานวิเคราะห์ข้อมูลตั้งแต่ทำความสะอาด สำรวจ สื่อสาร จนถึงสไลด์กับแดชบอร์ด ชุดข้อมูลตัวอย่างคือเพชร 53,940 แถว เปลี่ยนไปใช้กับข้อมูลชุดอื่นได้โดยแก้ที่ `src/pipeline/config.py` แล้วไล่ตาม [docs/SWAP_DATASET.md](docs/SWAP_DATASET.md)

## อ่านอะไรก่อน

หน้านี้เป็นประตูเดียว ถ้าจะทำงานต่อ ให้เปิดเอกสารตามลำดับนี้

| ต้องการอะไร | อ่านไฟล์นี้ | ได้อะไร |
|---|---|---|
| กฎเหล็กก่อนแตะข้อมูล | [docs/CLEANING_FLOW.md](docs/CLEANING_FLOW.md) | กระแสการทำความสะอาด ตัวเลขจริงที่หักไป และของที่ต้องถามก่อนทุกครั้ง |
| เปลี่ยนไปใช้ข้อมูลชุดใหม่ | [docs/SWAP_DATASET.md](docs/SWAP_DATASET.md) | จุดที่ต้องแก้ทั้ง 11 ขั้น และคำสั่งด่านตรวจทั้งเก้า |
| เข้าใจโครงสร้างโฟลเดอร์ `src` | [src/README.md](src/README.md) | แผนที่ว่าโฟลเดอร์ไหนทำอะไร |
| แก้ไปป์ไลน์ทำความสะอาด | [src/pipeline/README.md](src/pipeline/README.md) | ไฟล์สองตัวของไปป์ไลน์ และวิธีตั้ง `config.py` |
| ใช้ฟังก์ชันทำความสะอาดซ้ำ | [src/toolkit/README.md](src/toolkit/README.md) | รายการฟังก์ชัน outliers, coerce, missing, duplicates, textclean, dictionary, reconcile, validators |
| ทำงานกับโน้ตบุ๊ก | [src/notebook/README.md](src/notebook/README.md) | โน้ตบุ๊กสี่เล่มทำอะไร และวิธีรันให้ Run All ผ่าน |
| ใช้สคริปต์สร้างและตรวจ | [src/scripts/README.md](src/scripts/README.md) | สคริปต์สร้างโน้ตบุ๊ก export HTML และตรวจภาพ |
| ทำแดชบอร์ด | [dashboard/README.md](dashboard/README.md) | กระแสข้อมูล API และคำสั่งของแดชบอร์ด |
| ดูสเปกดีไซน์แดชบอร์ด | [dashboard/DESIGN.md](dashboard/DESIGN.md) | สัญญาสี ตัวอักษร ระยะ และสเปก component |
| เลือกชนิดกราฟ | [dashboard/docs/charts.md](dashboard/docs/charts.md) | สารบัญกราฟทั้งหมดและวิธีใช้ |
| ทำสไลด์ | [slides/README.md](slides/README.md) | สรุปสั้นและคำสั่งที่ใช้บ่อย |
| กฎละเอียดของสไลด์ | [slides/TEMPLATE.md](slides/TEMPLATE.md) | กฎตัวเลข ฟอนต์ การแก้ล้น และการส่งออก PDF กับ PPTX |
| แก้ตารางเกณฑ์ให้คะแนน | [Easy_Check/README.md](Easy_Check/README.md) | โครงสร้างไฟล์และวิธีแก้ `criteria.ts` |
| ดูเกณฑ์ให้คะแนนทั้งหมด | [Rubric.md](Rubric.md) | รายการเกณฑ์ข้อ 1 ถึง 7 พร้อมคะแนน |

เอกสารทุกฉบับถูกปรับให้ตรงกับชุดเพชรแล้ว แต่ `slides/` ยังอ่านคีย์ของชุดกาแฟอยู่ที่ระดับโค้ด ต้องทำตาม [docs/SWAP_DATASET.md](docs/SWAP_DATASET.md) ขั้นที่ 5 ถึง 7 ก่อนใช้งานจริง ถ้าเอกสารกับโค้ดไม่ตรงกัน ให้ยึดโค้ดและ `docs/SWAP_DATASET.md` เป็นหลัก

## โครงสร้างโปรเจกต์

| โฟลเดอร์ | หน้าที่ |
|---|---|
| `src/pipeline` | ทำความสะอาดข้อมูล อ่าน config แล้วรันให้ผลลัพธ์ byte-stable |
| `src/toolkit` | กล่องเครื่องมือทำความสะอาดที่ไม่ผูกกับข้อมูลชุดใด ใช้ซ้ำได้ทุกงาน |
| `src/notebook` | โน้ตบุ๊กสี่เล่ม คือ เตรียมข้อมูล สำรวจ สื่อสาร และสรุป EDA อ่านง่าย |
| `src/scripts` | สคริปต์สร้างโน้ตบุ๊ก ส่งออก HTML และส่งออก deck.json |
| `src/data` | ข้อมูลดิบและตัวอย่างย่อย |
| `src/output` | ผลลัพธ์ทำความสะอาด เช่น CSV ที่ใช้ในวิเคราะห์ต่อ |
| `slides` | สไลด์ Astro 32 หน้า ดึงตัวเลขจากไฟล์ JSON กลาง |
| `dashboard` | แดชบอร์ด Vite ใช้ React กับ Recharts อ่านพาร์เคียน์ผ่าน API |
| `Easy_Check` | หน้าเว็บตารางเกณฑ์ให้คะแนน มีลิงก์ไปยังโน้ตบุ๊กทั้งสี่ |
| `docs` | เอกสารประกอบ คือ กระแสการทำความสะอาดข้อมูล และคู่มือเปลี่ยนชุดข้อมูล |

## กฎการทำความสะอาดข้อมูล สำคัญที่สุด

การทำความสะอาดข้อมูลมีหลายทางที่ให้ผลไม่เหมือนกัน เช่น จะลบ จะเติม จะกู้คืน หรือจะปรับค่า ทุกทางต้องถามผู้ใช้ก่อนเสมอ ห้ามเลือกเองแม้ดูเหมือนชัดเจน

ก่อนเริ่มงานจริงให้แสดงกระแสข้อมูลกับตัวอย่างให้ผู้ใช้อ่าน แล้วรอการอนุมัติหรือเข้าสู่โหมดแผนก่อนแตะข้อมูล รายละเอียดกับตัวเลขจริงอยู่ใน [docs/CLEANING_FLOW.md](docs/CLEANING_FLOW.md)

## เริ่มต้นใช้งาน

```bash
uv sync                               # ติดตั้งไลบรารีฝั่ง Python
uv run python -m pipeline   # ทำความสะอาดและเขียนผลลัพธ์ลง src/output
```

จากนั้นเลือกทำต่อฝั่งใดฝั่งหนึ่ง มีคำสั่งละเอียดในหัวข้อของตัวเอง

## ขั้นตอนการทำงานทั้งชุด

ทำตามลำดับนี้ทุกครั้ง เริ่มจากทำความสะอาดข้อมูล แล้วไล่เก็บเกณฑ์ ไปต่อแดชบอร์ด และปิดท้ายที่สไลด์

### 1 ทำความสะอาดข้อมูล (CleanData)

แก้ `src/pipeline/config.py` ให้ตรงชุดข้อมูล แล้วรัน

```bash
uv run python -m pipeline
```

ก่อนลบ เติม กู้ หรือปรับแถวใด ต้องแสดง flow ใน [docs/CLEANING_FLOW.md](docs/CLEANING_FLOW.md) แล้วถามผู้ใช้ก่อนเสมอ ห้ามเลือกเอง

### 2 ไล่เก็บเกณฑ์ 1 ถึง 3.2.4

โน้ตบุ๊กเล่ม 1 ถึง 3 ครอบคลุมเกณฑ์ข้อ 1 ถึง 3.2.4 พอดี คือ `1_data_prep` ข้อ 1, `2_eda` ข้อ 2, และ `3_communication` ข้อ 3.1 ถึง 3.2.4 รันเล่มละเรื่องแล้ว export เป็น HTML ลง Easy_Check แล้วเช็ครับ เรนเดอร์

```bash
uv run python src/scripts/export_notebooks.py
uv run python src/scripts/check_notebook_images.py
```

ลิงก์ใน `Easy_Check` ผูกกับ anchor ของโน้ตบุ๊กทั้งสามอยู่แล้ว ต้องเช็คว่า anchor ครบก่อน build

### 3 ทำแดชบอร์ด (Dashboard)

เมื่อข้อมูลสะอาดแล้วค่อยต่อแดชบอร์ด

```bash
cd dashboard
bun run data
node scripts/verify-api-parity.mjs
bun run build
```

### 4 ทำสไลด์ (Slide) ปิดท้าย

สุดท้ายค่อยสร้างสไลด์ ให้ตัวเลขมาจากไฟล์กลางเท่านั้น

```bash
uv run python src/scripts/export_deck_json.py
cd slides
bun run data
bun run build
bun run check
bun run verify
```

## โน้ตบุ๊ก สรุปสั้น

มีโน้ตบุ๊กสี่เล่มใน `src/notebook` เล่มละหนึ่งงาน คือ `1_data_prep` เตรียมข้อมูล, `2_eda` สำรวจ, `3_communication` สื่อสาร, และ `4_eda_insight` สรุป EDA แบบอ่านง่าย ทุกเล่มมี cell ตั้งต้นที่ทำให้ `import pipeline` ใช้ได้แม้ไม่ได้ติดตั้งแพ็กเกจ และใช้ `plot_setup()` ที่จัด font ไทยให้อ่านได้ รันซ้ำได้ผลลัพธ์เท่าเดิม รายละเอียดอยู่ใน `src/notebook/README.md`

## กล่องเครื่องมือ สรุปสั้น

`src/toolkit` คือคลังฟังก์ชันทำความสะอาดข้อมูลที่ไม่ผูกกับข้อมูลชุดใด ทุกฟังก์ชันรับ `Series` หรือ `DataFrame` แล้วคืน mask หรือตารางรายงาน ไม่ดัดแปลงของเดิม และไม่เขียนชื่อคอลัมน์ตายตัว มีโมดูลด้าน outliers, coerce, missing, duplicates, textclean, dictionary, reconcile และ validators รายละเอียดอยู่ใน `src/toolkit/README.md`

## ไปป์ไลน์ทำความสะอาด สรุปสั้น

`src/pipeline` ทำความสะอาดแบบอ่านเป็นโซ่ได้ทีละขั้น โดยแยกค่าที่เจาะข้อมูลออกไปอยู่ที่ `config.py` ล้วน ส่วนตัวโค้ดเป็นโครงบางที่เรียก toolkit กับคำนวณสมการยอดตาม config รันด้วย `uv run python -m pipeline` แล้วมี `verify_reproducible()` ยืนยันว่ารันซ้ำได้ byte เท่าเดิม รายละเอียดอยู่ใน `src/pipeline/README.md`

## Easy Check สรุปสั้น

`Easy_Check` เป็นหน้าเว็บ Astro หน้าเดียวที่แสดงตารางเกณฑ์ให้คะแนน แต่ละช่องคะแนนเป็นลิงก์ไปยังโน้ตบุ๊กที่เกี่ยวข้องโดยใช้ anchor ผูกกับหัวข้อในโน้ตบุ๊ก รันด้วย `bun run dev` หรือ `bun run build` รายละเอียดอยู่ใน `Easy_Check/README.md`

## สไลด์ (Slides) ละเอียด

สไลด์เป็นเว็บสไลด์แบบเลื่อนลงมาหน้าเดียว ใช้ Astro กับ React มี 32 หน้าตามลำดับใน `src/components/slides/Slide01.astro` ถึง `Slide32.astro` หัวเรื่องคือคุณภาพและราคาเพชร ปัจจุบันสไลด์ยังอ่านคีย์ชุดกาแฟอยู่ ต้องปรับตาม [docs/SWAP_DATASET.md](docs/SWAP_DATASET.md) ขั้นที่ 5 ถึง 7 ก่อนใช้กับชุดเพชร

### ไฟล์กลางข้อมูลเดียว

ตัวเลขทุกตัวบนสไลด์ต้องมาจากไฟล์เดียวคือ `slides/src/data/deck.json` ห้ามพิมพ์ตัวเลขลงในมาร์กคอดโดยตรง สคริปต์ที่สร้างคือ `src/scripts/export_deck_json.py` ซึ่งอ่านผลจาก `src/output` แล้วเขียน deck.json คำสั่งรันจากรูท

```bash
uv run python src/scripts/export_deck_json.py
```

ไฟล์ deck.json ถูกสร้างด้วย `src/scripts/export_deck_json.py` คีย์ของไฟล์ต้องตรงกับที่สไลด์อ่านทุกไฟล์ ถ้าเปลี่ยนคีย์ต้องแก้ทั้งสองฝั่งพร้อมกัน ไม่งั้น `bun run verify` จะฟ้อง

### CSS เดียวและ Tailwind

ไฟล์ CSS เดียวคือ `src/styles/app.css` ห้ามใส่ `<style>` ใน component ใหม่ ต้องรวมที่ app.css เท่านั้น ตั้งค่า Tailwind เวอร์ชันสี่ผ่านไวต์ปลั๊กใน `astro.config.mjs` และใช้ token ใน `@theme` ของ app.css

### กราฟ

กราฟอยู่ใน `src/components/charts` มี BarSeries, BoxSeries, CategoryPair, ColumnSeries, Heatmap, HistogramSeries, LineSeries และไฟล์ธีม `theme.ts` ที่ให้ชุดสีกับสไตล์แกนและทูลทิป

### ส่งออก PDF และ PPTX

สคริปต์ `scripts/export_deck.py` บิลด์เว็บก่อน แล้วจับภาพด้วย headless Chrome ต่อเป็นสไลด์ ผลลัพธ์เป็นไฟล์ PDF และ PPTX ในโฟลเดอร์ `out` ต้องมีไลบรารีแยกใน `.venv-export` ตามที่ระบุใน `slides/TEMPLATE.md`

```bash
cd slides
uv venv .venv-export
uv pip install --python .venv-export -r requirements-export.txt
python scripts/export_deck.py
```

### ตรวจสอบก่อนส่ง

```bash
cd slides
bun install
bun run data     # สร้าง deck.json
bun run build
bun run check    # คาดหวัง overflow none และ code wrap none
bun run verify   # คาดหวัง deck ok
```

กฎสำคัญคือตัวเลขห้ามพิมพ์เอง ให้อ่านจาก deck.json เท่านั้น หนึ่งสไลด์ต่อหนึ่งไฟล์ เพิ่มหรือแก้ต้องทำสามอย่างพร้อมกันคือสร้างไฟล์ ใส่ import ใน coffee.astro และอ่านค่าจาก deck.json ฟอนต์อ่านได้ต่ำสุดคือ 1.3cqw แก้ล้นโดยตัดข้อความหรือเว้นวรรท ไม่ใช่ย่อฟอนต์

## แดชบอร์ด (Dashboard) ละเอียด

แดชบอร์ดเป็นเว็บ Vite ใช้ React กับ Recharts เขียนด้วย TypeScript และ Tailwind อ่านข้อมูลจากพาร์เคียน์ผ่าน API แบบ serverless หน้าหลักคือภาพรวมราคาและคุณภาพเพชร รองรับสองธีมสว่างและมืด

### กระแสข้อมูล

ข้อมูลไหลจากผลทำความสะอาดใน `src/output/diamonds_clean.csv` ผ่านสองขั้นในโฟลเดอร์ dashboard คือ `scripts/prepare-data.py` แปลง CSV เป็น JSON ใน public/data และ `scripts/build-parquet.mjs` แปลง JSON เป็นพาร์เคียน์ที่ `data/records.parquet` ด้วย DuckDB คำสั่งรวม

```bash
cd dashboard
bun run data     # เตรียม JSON และสร้างพาร์เคียน์
bun run dev      # เปิดเว็บ พร้อม API ที่ /api
bun run build    # บิลด์
```

### API

มี endpoint ใน `api` คือ records สำหรับดึงแถวแบบแบ่งหน้า, options สำหรับรายการค่าที่กรองได้, summary สำหรับยอดรวมกับสถิติ, และ export สำหรับส่งออก ตัวช่วยใน `api/_lib` มี db เชื่อม DuckDB อ่านพาร์เคียน์, query แปลงตัวกรองที่ปลอดภัย, summary คำนวณสรุป, http จัดการคำตอบ และ meta อ่าน metadata ตอนพัฒนา `scripts/vite-api-plugin.ts` จะรัน /api ในเซิร์ฟเวอร์ไวต์ด้วยคำขอแบบจริง

### หน้าภาพรวม

มีการ์ด KPI สี่ใบคือราคารวมทั้งชุด, จำนวนเพชร, ราคาเฉลี่ยต่อเม็ด, และน้ำหนักรวม ตามด้วยกราฟที่เรียงตามลำดับ คือ ราคารวมรายทรงตัด, ราคารวมรายสี, ราคารวมรายความสะอาด, ราคาเฉลี่ยต่อเม็ดรายทรงตัด, ฮิสโตแกรมราคา, กล่องราคาตามทรงตัด, กล่องน้ำหนักตามสี, บันทึกคุณภาพข้อมูล และเมทริกซ์สหสัมพันธ์

### ตัวกรองกับหน้าสำรวจ

ตัวกรองรองรับการค้นหา ทรงตัด สี ความสะอาด สถานะติดธง และช่วงราคา หน้าสำรวจแสดงตารางคอลัมน์ของเพชรที่กรอง เรียง และแบ่งหน้าได้ พร้อมสรุปสถิติและกราฟกลุ่ม

### ส่งออกและเข้าสู่ระบบ

ปุ่มส่งออกรองรับ CSV และ XLSX ชื่อไฟล์รูปแบบ `diamonds-filtered-จำนวน.นามสกุล` ส่วน XLSX มีสามชีตคือสรุป ข้อมูล และคำอธิบายคอลัมน์ การเข้าสู่ระบบเป็นบัญชีสาธิตที่อ่านจาก `src/lib/config.ts` ชื่อผู้ใช้ demo รหัสผ่าน dashboard123 และเป็นการตรวจสอบสาธิตเท่านั้น ไม่ใช่ระบบความปลอดภัยจริง

### ตรวจสอบ

```bash
cd dashboard
node scripts/verify-api-parity.mjs   # คาดหวัง PARITY OK
bun run lint
bunx tsc -b
```

กฎสำคัญคือตัวเลขผลลัพธ์ห้ามพิมพ์ลง component ให้คำนวณจาก payload ทั้งหมด สีให้ใช้จาก token หรือไฟล์ธีมกลางใน `src/components/charts/library/shared.ts` คือน้ำเงินเป็นข้อมูลหลัก ส้มเป็นค่าที่เน้น และน้ำเงินจางเป็นค่าปกติ ตัวเลขให้ใช้รูปแบบ tabular ผ่าน `src/lib/format.ts`

## การตรวจสอบก่อนใช้งาน

| ฝั่ง | คำสั่ง | ผลที่คาดหวัง |
|---|---|---|
| ไปป์ไลน์ | `uv run python -m pipeline` | reproducible 12 artefacts identical |
| เศษชุดข้อมูลเก่า | `uv run python src/scripts/check_dataset_leftovers.py` | LEFTOVERS none |
| กล่องเครื่องมือ | `PYTHONPATH=src uv run python src/toolkit/verify.py` | ALL PASS |
| ภาพในโน้ตบุ๊ก | `uv run python src/scripts/check_notebook_images.py` | ALL IMAGES OK |
| สไลด์ | `cd slides && bun run check && bun run verify` | overflow none และ deck ok |
| แดชบอร์ด | `cd dashboard && node scripts/verify-api-parity.mjs` | PARITY OK |
| Easy Check | `cd Easy_Check && bun run build` | build ผ่าน anchor ครบ |