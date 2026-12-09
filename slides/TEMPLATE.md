# TEMPLATE.md

ชุดสไลด์นี้สร้างจากข้อมูลจริงชุดหนึ่ง ใช้เป็นแกนหลักแล้วลอกไปทำชุดใหม่ได้ โดยมีไฟล์กลางอยู่หนึ่งไฟล์คือ `src/data/deck.json` ซึ่ง Python เป็นคนเขียน สไลด์อ่านแต่ไม่คำนวณเอง ปัจจุบันสไลด์ยังอ่านคีย์ของชุดข้อมูลร้านกาแฟอยู่ ต้องปรับตาม `docs/SWAP_DATASET.md` ขั้นที่ 5 ถึง 7 ก่อนใช้กับชุดอื่น

## เริ่มโปรเจกต์ใหม่

คัดลอกโฟลเดอร์ `slides/` ไปทั้งชุด แล้วรันตามลำดับนี้

```bash
bun install
bun run data
bun run build
bun run check
bun run verify
```

`check` ต้องได้ `overflow none` และ `verify` ต้องได้ `deck ok` เปิดดูด้วย `bun run preview` แล้วเข้าไปที่ `/coffee` ต้องเสิร์ฟผ่าน HTTP เท่านั้น เพราะ asset ใช้ path ยึดต้นทางของโปรเจกต์ เปิดด้วย `file://` จะไม่เรนเดอร์

## โครงสร้างโปรเจกต์

| ไฟล์ | หน้าที่ |
| --- | --- |
| `src/data/deck.json` | ไฟล์ข้อมูลกลาง ไฟล์เดียว Python เขียน ห้ามแก้มือ |
| `src/styles/app.css` | CSS ทั้งหมดอยู่ที่นี่ที่เดียว บน Tailwind v4 |
| `src/components/Slide.astro` | โครงสไลด์ รับ `label` กับ `variant` |
| `src/components/slides/SlideNN.astro` | สไลด์หนึ่งหน้าต่อหนึ่งไฟล์ |
| `src/components/charts/*` | กราฟ Recharts และ SVG วาดเอง |
| `src/pages/coffee.astro` | จุดเดียวที่นำเข้าสไลด์ทั้งหมด |
| `scripts/check_overflow.mjs` | ตรวจว่าไม่มี element ล้นกรอบสไลด์ |
| `scripts/export_deck.py` | ถ่ายทั้ง 39 หน้าแล้วประกอบเป็น PDF และ PPTX |
| `../src/scripts/export_deck_json.py` | เขียน `deck.json` |
| `../src/scripts/verify_deck.py` | ตรวจว่าเลขบนสไลด์มาจาก `deck.json` จริง |

## สัญญาข้อมูล

ตัวเลขทุกตัวบนสไลด์ต้องมาจาก `deck.json` เท่านั้น ห้ามพิมพ์ตัวเลขลงใน markup โดยตรง เพราะ `verify` จะจับได้ว่าไม่มีในไฟล์ข้อมูล

โครงของไฟล์มีสองส่วน คือ `kpis` กับ `schema` ที่เป็นค่ารวมทั้งชุด และส่วนที่เหลือเป็นรายการตามหมวด คีย์ทั้งหมดเขียนโดย `src/scripts/export_deck_json.py` ถ้าเปลี่ยนคีย์ต้องแก้สคริปต์และสไลด์พร้อมกัน ไม่งั้น `verify` จะฟ้อง

ชื่อภาษาไทยอยู่ในไฟล์ข้อมูลแล้ว สไลด์ไม่ต้องแปลเอง และ `meta.unknownLabel` คือข้อความที่ใช้แทนหมวดที่ว่าง

ลำดับที่ต้องรันเมื่อข้อมูลต้นทางเปลี่ยน

```bash
uv run python -m pipeline
cd slides
bun run data
bun run verify
bun run build
bun run check
```

ผลลัพธ์ของ `export_deck_json.py` ต้องเหมือนกันทุกครั้งที่ข้อมูลไม่เปลี่ยน ถ้าไม่เหมือน ให้หาว่ามีการใส่เวลาหรือใส่การเรียงที่ไม่สามัญ

## เพิ่มหรือแก้สไลด์

หนึ่งหน้าต้องแก้สามจุดพร้อมกัน ถ้าลืมจุดใด `verify` จะจับได้

1. สร้างไฟล์ใน `src/components/slides/` ตั้งชื่อต่อจากหน้าล่าสุด
2. นำเข้าและใช้งานใน `src/pages/coffee.astro`
3. อ่านค่าจาก `deck.json` เท่านั้น และไม่มี `<style>` ในไฟล์สไลด์

กฎของสไลด์ชุดนี้

- ห้ามใส่ `<style>` ใน component ใด เพิ่ม selector ที่ `src/styles/app.css`
- ตัวเลขมาจาก `deck.json` ทุกตัว รวมถึงจำนวนแถวและสัดส่วน
- ข้อความภาษาไทยเขียนในสไลด์ได้ แต่ตัวเลขห้าม
- กราฟวางใน `.chart-box` เท่านั้น
- ฟอนต์อ่านได้ตั้งแต่ `1.3cqw` ขึ้นไป ห้ามต่ำกว่านี้

## ส่งออก PDF และ PPTX

ต้องใช้ Python อีก environment หนึ่ง เพื่อไม่ให้รบกวนของโปรเจกต์หลัก ติดตั้งครั้งเดียว

```bash
uv venv .venv-export
uv pip install --python .venv-export -r requirements-export.txt
```

จากนั้นรัน `bun run export` จะได้ `out/Cafe_Sales_Deck.pdf` และ `.pptx` ถ้าติดตั้ง `python-pptx` ไว้ ถ้าไม่มีจะได้ PDF อย่างเดียวและไม่ถือว่า error

ตัว script จะเช็ดทุก element ของสไลด์ก่อนถ่าย ถ้าไม่ผ่านให้แก้ที่ `app.css` ไม่ใช่ลดฟอนต์

## เปลี่ยนแบรนด์

| ไฟล์ | สิ่งที่ต้องแก้ |
| --- | --- |
| `src/styles/app.css` | สีที่ `@theme` และชุดฟอนต์ |
| `src/pages/coffee.astro` | ชื่อหน้าและลำดับสไลด์ |
| `Slide01.astro` | ชื่อผู้จัดทำและที่ปรึกษา |
| `Slide39.astro` | ข้อความปิดท้าย |
| `scripts/export_deck.py` | `OUTPUT_NAME` คือชื่อไฟล์ที่ได้ |
| `../Cleaning/scripts/export_deck_json.py` | `LABELS` คือคำแปลชื่อหมวด |
| `TEMPLATE.md` | คำอธิบายโปรเจกต์นี้ |

## ตรวจสอบก่อนส่ง

| ขั้น | ผ่านเมื่อ |
| --- | --- |
| `bun run verify` | `deck: ok` |
| `bun run build` | 0 errors และได้ `dist/coffee/index.html` เท่านั้น |
| `bun run check` | `overflow: none` และ `code wrap: none` |
| `bun run export` | ได้ `out/Cafe_Sales_Deck.pdf` และ `.pptx` |
| `grep -rn "<style" src/` | ไม่พบ |
| `grep -rln "data/coffee" src/` | ไม่พบ |

## กับดักที่เจอมาแล้ว

1. เคยมีสไลด์พิมพ์เลขเองโดยไม่ต่อข้อมูล เลขจึงขัดกับไฟล์ข้อมูลหลายตัว `verify` ที่ fail คือจุดที่ต้องแก้ ไม่ใช่จุดที่ต้องปิด
2. เคยมี generator สองตัวเขียนไฟล์เดียวกัน ตัวที่มีข้อมูลน้อยกว่ารันทีหลังจะลบข้อมูลที่สไลด์ใช้ ตอนนี้เหลือตัวเดียว
3. Tailwind v4 มี preflight ที่รีเซ็ต margin และ border ของ table กับ h2 จึงต้องมี `@layer base` ซ้อนกลับ
4. `cqw` ยึดขนาดของ `.s` ไม่ใช่หน้าจอ ถ้าเอา `container-type` ออก ตัวอักษรจะไม่ย้วยตามสไลด์
5. `.s` ล็อกอัตราส่วน 16 ต่อ 9 ถ้าเนื้อหายาวเกินกรอบ `check` จะจับ ให้แก้ด้วยการตัดข้อความหรือลดระยะ ไม่ใช่ลดฟอนต์ต่ำกว่า `1.3cqw`