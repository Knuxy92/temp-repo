# เปลี่ยนชุดข้อมูลในเทมเพลตนี้

เทมเพลตนี้ไม่ได้เป็นไฟล์เปล่า แต่เป็นตัวอย่างที่รันผ่านครบทั้งสี่ด่านด้วยชุดข้อมูลเพชร ถ้าจะเปลี่ยนไปใช้ชุดข้อมูลอื่น ต้องแก้ตามลำดับด้านล่างแล้วรันด่านตรวจทุกข้อ เอกสารนี้บอกจุดที่ต้องแก้ทั้งหมดและคำสั่งที่ใช้ยืนยันผล

## หลักการ

ตัวเลขทุกตัวต้องไหลจากไฟล์ข้อมูลต้นทางไปยังไฟล์กลาง แล้วค่อยไปถึงหน้าจอ ห้ามพิมพ์ตัวเลขลง component ห้ามแก้แถวข้อมูลเองโดยไม่ถามผู้ใช้ก่อน และผลลัพธ์ต้องรันซ้ำได้ byte เท่าเดิม

## ลำดับที่ต้องทำ

### 1. วางไฟล์ข้อมูล

วางไฟล์ที่ `src/data/<ชื่อชุด>.csv` แล้วเปิดดูหัวตารางจริงก่อนแก้โค้ด เพราะชื่อคอลัมน์เป็นตัวกำหนดทุกอย่างถัดไป

### 2. แก้ `src/pipeline/config.py`

ไฟล์นี้เป็นที่เดียวที่เก็บค่าที่ผูกกับชุดข้อมูล

- `DATASET_NAME` ชื่อที่ใช้ตั้งชื่อไฟล์ผลลัพธ์
- `RAW_PATH` ชี้ไปที่ไฟล์ข้อมูลใหม่
- `SCHEMA_COLUMNS` รายชื่อคอลัมน์ทั้งหมดตามลำดับจริง
- `KEY_COLUMNS` คีย์หลักที่ต้องไม่ซ้ำ
- `BUSINESS_KEY_COLUMNS` คอลัมน์ที่ใช้ตัดแถวซ้ำเชิงธุรกิจ
- `CATEGORY_COLUMNS`, `NUMERIC_COLUMNS`, `INTEGER_COLUMNS`, `DATE_COLUMNS` แยกชนิดให้ตรง
- `CANONICAL_DOMAINS` กับ `DOMAIN_FIXES` ค่าที่อนุญาตและวิธีแก้สะกดผิด
- `EQUATION_COLUMNS` สมการที่ใช้ตรวจหรือกู้ค่า ถ้าไม่มีให้เหลือพจนานุกรมว่าง
- `FLAG_COLUMNS` ชื่อคอลัมน์ธงที่ pipeline จะสร้าง
- `COLUMN_UNITS` กับ `COLUMN_NOTES` คำอธิบายภาษาไทยสำหรับ data dictionary

ถ้าชุดใหม่มีคอลัมน์แรกที่ไม่มีชื่อและเป็นเลขแถว ให้ `load_raw()` เปลี่ยนชื่อให้เป็นคีย์หลักอัตโนมัติ ซึ่งทำงานอยู่แล้วใน `src/pipeline/pipeline.py`

### 3. ตรวจ `src/pipeline/pipeline.py`

โค้ดส่วนนี้ขับด้วยคอนฟิกแล้ว แต่มีสองจุดที่ต้องดู

- `repair_dates` ทำงานเฉพาะคอลัมน์ใน `DATE_COLUMNS` ถ้าชุดใหม่ไม่มีวันที่ก็ข้ามได้เลย
- `recover_outliers` กู้ค่าด้วย `EQUATION_COLUMNS` ถ้าชุดใหม่ไม่มีสมการ ต้องปิดขั้นนี้หรือปล่อยให้ไม่มีอะไรถูกกู้

### 4. รันด่านที่ 1

```
uv run python -m pipeline
```

ต้องเห็น `reproducible: N artefacts identical` และไฟล์ใน `src/output` ครบตามที่ pipeline เขียน

### 5. แก้ `src/scripts/export_deck_json.py`

ไฟล์นี้ยังผูกกับชุดเพชรอยู่ ต้องแก้

- `RAW_CSV`, `CLEAN_CSV`, `FILLED_CSV`, `REPAIR_CSV`, `AUDIT_CSV`, `MISSING_CSV` ชี้ไฟล์ใหม่
- `GROUP_COLUMNS` และ `LABELS` เปลี่ยนเป็นหมวดของชุดใหม่ พร้อมคำแปลไทย
- `TYPE_TARGETS` เปลี่ยนชนิดให้ตรงคอลัมน์ใหม่
- `group_stats`, `monthly_stats`, `histogram_bins`, `box_stats`, `correlation`, `outlier_profile`, `equation_mismatch` เปลี่ยนชื่อคอลัมน์ที่อ้างถึง
- `build_payload` ปรับคีย์ของ payload ให้ตรงกับที่สไลด์อ่าน

### 6. แก้ `src/scripts/verify_deck.py`

ตัวตรวจนี้เทียบสไลด์กับ `deck.json` ถ้า payload เปลี่ยนคีย์ ต้องแก้รายการคีย์ที่ตรวจด้วย

### 7. แก้สไลด์ใน `slides/src/components/slides`

ทุกไฟล์ที่อ่าน `deck.json` ต้องอ่านคีย์ใหม่ และห้ามพิมพ์ตัวเลขลงในไฟล์

```
grep -rn "deck\." slides/src/components/slides | head -40
```

### 8. แก้ฝั่งข้อมูลแดชบอร์ด

- `dashboard/scripts/prepare-data.py` อ่านไฟล์สะอาดชุดใหม่ และเขียน `overview.json`, `records.json`, `meta.json`
- `dashboard/scripts/build-parquet.mjs` แปลง `records.json` เป็น parquet ต้องแก้รายชื่อคอลัมน์
- `dashboard/api/_lib/query.ts`, `summary.ts`, `db.ts` และ `dashboard/api/*.ts` เปลี่ยนตัวกรองและคีย์สรุป
- `dashboard/src/lib/config.ts` ป้ายชื่อหมวดและคำแปล
- `dashboard/src/lib/filters.ts` ตรรกะกรองฝั่งหน้าเว็บ

### 9. แก้หน้าและคอมโพเนนต์แดชบอร์ด

- `dashboard/src/pages/DashboardPage.tsx` KPI และชุดกราฟ
- `dashboard/src/pages/ExplorerPage.tsx` คอลัมน์ตารางและตัวกรอง
- `dashboard/src/components/SummaryPanel.tsx`, `FilterBar.tsx`, `surveyColumns.ts`
- `dashboard/src/components/charts/Charts.tsx` หัวข้อและคำอธิบาย

### 10. แก้โน้ตบุ๊ก

- `src/scripts/builders_1.py`, `builders_2.py`, `builders_3.py`, `build_notebook_4.py`
- `src/toolkit/charts.py` ถ้าชุดใหม่ต้องใช้กราฟชนิดอื่น

### 11. แก้ `Easy_Check/src/data/criteria.ts`

ลิงก์ anchor ต้องตรงกับ anchor ในโน้ตบุ๊กจริง

## คำสั่งด่านตรวจ

รันตามลำดับนี้ ต้องผ่านทุกข้อ

```
uv run python -m pipeline
uv run python src/scripts/check_dataset_leftovers.py
cd src/scripts && uv run python generate_all.py && uv run python build_notebook_4.py
cd ../.. && uv run jupyter nbconvert --to notebook --execute --inplace src/notebook/1_data_prep.ipynb
uv run jupyter nbconvert --to notebook --execute --inplace src/notebook/2_eda.ipynb
uv run jupyter nbconvert --to notebook --execute --inplace src/notebook/3_communication.ipynb
uv run jupyter nbconvert --to notebook --execute --inplace src/notebook/4_eda_insight.ipynb
uv run python src/scripts/export_notebooks.py
uv run python src/scripts/check_notebook_images.py
cd dashboard && bun run data && node scripts/verify-api-parity.mjs && bun run build
cd ../slides && bun run data && bun run build && bun run check && bun run verify
```

ผลที่ต้องเห็นคือ `reproducible`, `LEFTOVERS none`, `ALL IMAGES OK`, `PARITY OK`, `overflow none` และ `deck ok`

## จุดที่เคยพลาด

สามจุดนี้ทำให้งานพังเงียบ ๆ มาแล้ว

- `slides/package.json` ชี้ `../Cleaning/scripts` ที่ไม่มีอยู่ ต้องเป็น `../src/scripts`
- `dashboard/scripts/prepare-data.py` เคยเขียน JSON ด้วย encoding ของระบบ Windows ทำให้ข้อความไทยเพี้ยน ต้องระบุ `encoding="utf-8"` ทุกครั้งที่เขียนไฟล์
- `src/scripts/export_deck_json.py` ต้องนำเข้า `pipeline` ได้ ซึ่งต้องมี `src/pipeline/__init__.py` ที่ชี้ `__path__` ไปที่ `src`