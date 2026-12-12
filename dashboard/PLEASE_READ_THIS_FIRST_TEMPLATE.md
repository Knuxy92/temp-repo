# TEMPLATE.md

Template นี้คือแดชบอร์ดวิเคราะห์ตารางข้อมูลชุดเดียว ใช้ Lumen design system สองธีม คือ White กับ Dark และแยกฝั่ง client ออกจากฝั่ง serverless API ที่อ่านข้อมูลผ่าน DuckDB บนไฟล์ Parquet เอกสารนี้อธิบายสถาปัตยกรรมของเทมเพลต ไม่ผูกกับชุดข้อมูลใดชุดหนึ่ง ตัวอย่างที่รันอยู่ตอนนี้คือชุดเพชร

เอกสารฉบับนี้ตรวจกับของจริงทุกข้อแล้ว ณ วันที่แก้ ถ้าอนาคตโค้ดเปลี่ยนให้ตรวจใหม่ด้วยชุดคำสั่งในหัวข้อ "ตรวจสอบก่อนใช้"

## สิ่งที่มีให้ตั้งแต่ต้น

- หน้าใน `src/pages/` สามหน้า คือ `DashboardPage` ภาพรวม KPI กับกราฟ, `ExplorerPage` สำรวจข้อมูลด้วยตัวกรองหลายมิติ ตารางเรียงได้ และ pagination 100, 200, 500, 1000 และ `LoginPage` หน้าเข้าสู่ระบบ ส่วนหน้า gallery ที่ใช้ข้อมูลจำลองถูกนำออกแล้ว
- เมนูมีสองรายการคือ `/` กับ `/explorer` ตามที่ `NAV_ITEMS` ใน `src/lib/config.ts:92` กำหนด ส่วนหน้า login เป็นราย route ใน `src/App.tsx:24`
- ระบบดีไซน์สองธีมตาม `DESIGN.md` ธีมเริ่มต้น White ตั้งไว้ที่ `index.html:2` สลับผ่าน `src/components/ThemeToggle.tsx` และเก็บที่ `localStorage` คีย์ `lumen-theme` ใน `src/lib/theme.ts:3`
- auth แบบสาธิต คือ `demo` กับ `dashboard123` ตรวจที่ `src/lib/auth.ts:64` เก็บ session ที่ `localStorage` ไม่มี backend จริง
- pipeline ข้อมูลสองขั้น คือ `scripts/prepare-data.py` แปลง CSV เป็น JSON แล้ว `scripts/build-parquet.mjs` แปลง JSON เป็น Parquet ผูกกับ `predev` กับ `prebuild` ใน `package.json:7,9`
- serverless API ที่ `/api/*` สี่ตัว คือ `options`, `records`, `summary`, `export` ทำงานจริงบน Vercel และรัน dev ผ่าน `scripts/vite-api-plugin.ts` ที่ `vite.config.ts:8` ผูกไว้ ใช้ handler ตัวเดียวกันทั้งสองฝั่ง
- export สองช่องทาง คือ PDF ฝั่ง client ด้วย `html-to-image` กับ jsPDF และไฟล์ฝั่ง server ที่ stream เป็น CSV หรือ XLSX ด้วย `exceljs`
- chart library 18 แบบที่ `src/components/charts/library/` สารบัญอยู่ที่ `docs/charts.md`

## สถาปัตยกรรม

```text
เบราว์เซอร์ (Vite + React + TypeScript)
  ├─ หน้า Overview  อ่าน public/data/overview.json (static) ผ่าน useOverview
  ├─ หน้า Explorer  เรียก /api/options | /api/records | /api/summary ผ่าน useExplorerData
  └─ export PDF     src/lib/export.ts (html-to-image + jsPDF)

Vercel serverless (api/*.ts) อ่าน data/records.parquet ผ่าน @duckdb/node-api
  ├─ api/options.ts   รายการค่าที่เลือกได้ พร้อม meta
  ├─ api/records.ts   แถวตามตัวกรอง พร้อม pagination
  ├─ api/summary.ts   สรุปและสถิติกราฟตามตัวกรอง
  └─ api/export.ts    ไฟล์ CSV หรือ XLSX แบบ stream
  api/_lib/           db.ts http.ts meta.ts query.ts summary.ts
```

ตอน dev `scripts/vite-api-plugin.ts` จับ `/api/<ชื่อ>` แล้วเรียก handler ใน `api/<ชื่อ>.ts` ด้วย `Request` กับ `Response` ตัวเดียวกับที่ Vercel รันจริง จึงไม่ต้องรัน `vercel dev`

## เริ่มโปรเจกต์ใหม่

1. คัดลอกโฟลเดอร์โปรเจกต์ไปเป็นชื่อใหม่ แล้วตั้งชื่อให้ตรงงาน
2. แก้ branding และป้ายภาษาไทยตามรายการด้านล่าง
3. นำ CSV ที่ clean แล้วไปวางใน `data/` แล้วปรับ `LOCAL_SOURCE` กับ `WORKSPACE_SOURCE` ใน `scripts/prepare-data.py:14`
4. รันตามลำดับ

```bash
bun install
bun run data
bun run dev
```

5. ก่อนส่งงาน

```bash
bun run build
bun run lint
node scripts/verify-api-parity.mjs
```

ถ้าไม่มี source CSV และ `public/data/` มีไฟล์ครบ `run-prepare-data.py` จะข้ามการสร้างใหม่และพิมพ์ว่า "ข้ามการสร้างใหม่" ให้ทำงานต่อได้ปกติ ที่ `scripts/run-prepare-data.py:70`

บน Windows ที่เปิด app execution alias ของ Python ไว้ `python3` จะถูกเปลี่ยนเส้นทางไป Microsoft Store แล้วสะดุด `predev` กับ `prebuild` ให้แก้เป็น `python` ใน `package.json` หรือปิด alias แล้วติดตั้ง Python จริง

## เปลี่ยน branding

| ไฟล์ | สิ่งที่ต้องแก้ |
|---|---|
| `src/lib/config.ts` | `APP_NAME`, `APP_SUBTITLE`, ป้าย map ภาษาไทย (`HEART_STATUS_LABELS`, `SEX_LABELS`, `GENHEALTH_LABELS`, `DIABETIC_LABELS`, `BMI_ISSUE_LABELS`), `NAV_ITEMS`, `DEMO_CREDENTIALS` และ storage keys ทั้งหมด ส่วน endpoint ของ `/api/*` อยู่ที่ `src/lib/api.ts` ไม่ใช่ที่นี่ ที่นี่มีแค่ `OVERVIEW_ENDPOINT` กับ `META_ENDPOINT` ของฝั่ง static |
| `index.html` | `<title>`, meta description, `lang`, preload fonts, `theme-color` และ bootstrap สลับธีม |
| `public/favicon.svg` | โลโก้ใหม่ |
| `public/fonts/` | ชุดฟอนต์ใหม่ แล้วแก้ `@font-face` ใน `src/index.css` กับ preload ใน `index.html` |
| `src/components/layout/Sidebar.tsx` | `BrandMark` ข้อความแบรนด์สองบรรทัดและไอคอนเมนูให้ตรงกับ `NAV_ITEMS` |
| หน้าใน `src/pages/` | หัวข้อ Breadcrumb และคำอธิบายบน `AppShell`, ข้อความสรุปท้ายหน้า และข้อความไทยทั้งหมด |
| `src/components/FilterBar.tsx` | ป้ายช่องค้นหาและกลุ่ม chip ตัวกรอง, placeholder |
| `src/components/SummaryPanel.tsx` | ป้ายค่าสรุปฝั่งขวา |

## เปลี่ยน dataset

ลำดับคือ แก้ `scripts/prepare-data.py` ให้ได้ payload ใหม่ก่อน แล้วค่อยแก่ฝั่ง TypeScript และ API ให้ตรงกัน

### 1. `scripts/prepare-data.py`

อ่าน CSV แล้วเขียน `public/data/overview.json`, `records.json`, `meta.json` และยังคัดลอก CSV ไป `public/data/` ด้วย ที่ `scripts/prepare-data.py`

สิ่งที่ต้องปรับ คือ `kpis`, `build_top_risks`, `build_age_sex_trend`, `build_risk_score_tiers`, group summaries, `build_bmi_distribution`, `build_distribution_boxplots`, `build_correlation` และ `build_records_payload` ซึ่งเข้ารหัสคอลัมน์ข้อความเป็น `dictionary` แล้วบีบแถวเป็น tuple

### 2. `scripts/build-parquet.mjs`

แปลง `public/data/records.json` เป็น `data/records.parquet` พร้อม `data/meta.json` ด้วย DuckDB ลำดับคอลัมน์และชนิดข้อมูลต้องตรงกับ `SurveyRow` ใน `src/lib/schema.ts:163` และตรงกับ `ROW_COLUMNS` ใน `api/records.ts:7` ตอนนี้ทั้งสามที่ตรงกัน 18 คอลัมน์ ไม่มี mismatch

### 3. `src/lib/schema.ts` และ `src/lib/apiTypes.ts`

กำหนด interface ของ `OverviewData`, `SurveyRecord`, tuple `SurveyRow` และ response ของ API คือ `OptionsResponse`, `RecordsResponse`, `SummaryResponse` ให้ตรงกับที่ `prepare-data.py` และ `api/*` สร้าง

### 4. `src/lib/filters.ts` และ `src/lib/surveyColumns.ts`

- `filters.ts`: `toRecords` ถอดรหัส tuple ตามลำดับใหม่, มิติใน `Filters`, `applyFilters`, `summarize`, `buildExplorerStats` และ `buildFilterOptions` ฝั่ง client ใช้เป็นค่าตั้งต้นกันกรณี API ยังไม่พร้อม
- `surveyColumns.ts`: นิยาม `TableColumn` พร้อม `sortValue` ไว้จุดเดียว ค่าว่างคือ `null`, `undefined`, `''`, `'ยังไม่ระบุ'` ถูกปักไว้ท้ายสุดเสมอทั้งการเรียงขึ้นและลง

### 5. `api/_lib` และ `api/*`

- `query.ts`: แปลง `Filters` เป็น `WHERE` ของ DuckDB ค้นหาแบบไม่สนตัวพิมพ์ หลายค่าในมิติเดียวกันแบบ OR ต่างมิติแบบ AND และ `high` แยก AND ตรวจ `page` กับ `pageSize` ให้อยู่ในช่วงที่กำหนด
- `db.ts`: `SEARCH_TEXT` และชุดป้ายต้องตรงกับ `src/lib/config.ts` เพราะฝั่ง client ใช้ haystack เดียวกันตอน filter ใน `filters.ts` และตั้ง `temp_directory` กับ `home_directory` ไว้ที่ `tmpdir()` ของ Node ซึ่งบน Vercel Linux คือ `/tmp`
- `summary.ts`: สถิติกราฟตามตัวกรอง
- `export.ts`: ชนิดไฟล์และชุดคอลัมน์ที่ stream ออกไป ตอนนี้รองรับ `csv` กับ `xlsx`

### 6. ฝั่ง UI

| ไฟล์ | สิ่งที่อ้างข้อมูล |
|---|---|
| `src/pages/DashboardPage.tsx` | KPI 4 ใบ กราฟ 12 ชุด เวลาตัดข้อมูลท้ายหน้า และปุ่ม Export PDF ที่ capture element ของหน้าเป็นภาพแล้วตัดเป็นหน้า |
| `src/pages/ExplorerPage.tsx` | คอลัมน์จาก `surveyColumns.ts`, pagination, ปุ่ม Export Excel กับ CSV ที่เรียก `/api/export` และกราฟในโหมดกราฟ |
| `src/hooks/useExplorerData.ts` | โหลด options, records, summary จาก `/api/*` พร้อม abort และแยกสถานะ loading |
| `src/lib/export.ts` | `captureElement` กับ `exportOverviewPdf` โหลด jsPDF 2.5.1 จาก cdnjs ตอนใช้งาน |
| `src/components/charts/Charts.tsx` | หัวข้อ คำอธิบาย `ariaLabel` และ `table` ประกอบกราฟทุกใบ รายละเอียดใน `docs/charts.md` |
| `src/components/LoadingSkeletons.tsx` | `EXPLORER_COLUMN_WIDTHS` ให้ตรงกับจำนวนและความกว้างคอลัมน์ของตาราง Explorer |

### 7. ตรวจ

```bash
bun run data
bun run build
bun run lint
node scripts/verify-api-parity.mjs
bun run dev
```

เปิดทุกหน้า ทดสอบตัวกรอง คลิกหัวคอลัมน์เพื่อเรียงสามสถานะ ทดสอบ pagination และปุ่ม export และเทียบตัวเลขบนจอกับผลจาก `prepare-data.py` ให้ตรงกัน

## ธีมและดีไซน์

- ธีมอยู่ที่ `data-theme` ของ `<html>` ค่า `white` เริ่มต้นกับ `dark` ทุกอย่างมาจาก token ใน `src/index.css` ห้ามใส่สีตรงใน component
- สลับธีมผ่าน `src/components/ThemeToggle.tsx` กับ `src/lib/theme.ts` เก็บที่ `localStorage` คีย์ `lumen-theme` ครอบ try/catch
- ตัวเลขทุกแห่งใช้ `font-variant-numeric: tabular-nums` และฟังก์ชันใน `src/lib/format.ts` ห้ามปั้นรูปแบบกระจัดกระจายใน component
- กราฟอ่านสีจาก token `--chart-1` ถึง `--chart-5` และวาดใหม่เมื่อเปลี่ยนธีม

## ตรวจสอบก่อนใช้

ผลที่วัดได้จริงบนหน้านี้ วันที่แก้เอกสาร

| ขั้น | ผล |
|---|---|
| `bun run lint` | 6 warnings 0 errors บน 79 ไฟล์ |
| `bunx tsc -b` | ผ่าน |
| `bunx vite build` | ผ่าน ได้ `dist/` |
| `node scripts/verify-api-parity.mjs` | `PARITY OK` ทุกกรณี รวมถึงกรณี SQL injection ที่ถูกกันได้ |
| `/api/options` | `rowCount 204000` `knownTargetCount 193952` ตรงกับ `overview.json` |
| `/api/records` | `total 204000` คืน 100 แถวตาม `pageSize` |
| `bun run build` บน Windows | ไม่ผ่าน เพราะไม่มี `python3` ดูหัวข้อเริ่มโปรเจกต์ใหม่ |

## ข้อควรรู้

- `data/` ในโปรเจกต์ต้องอยู่กับโปรเจกต์และถูก `includeFiles` ใน `vercel.json:6` เพราะ build บน cloud อ่านไฟล์นอกโฟลเดอร์ไม่ได้ ส่วน `public/data/` เก็บ JSON สำหรับหน้าแรกและ static
- DuckDB บน Vercel เขียนได้เฉพาะ `/tmp` จึงตั้ง `temp_directory` กับ `home_directory` ไว้ที่ `tmpdir()` ของ Node ใน `api/_lib/db.ts:59`
- `scripts/run-prepare-data.py` ค้นหา Python ที่มี pandas จาก `.venv` หรือ `venv` ในโปรเจกต์ โฟลเดอร์แม่ และ repo root แล้วค่อยสลับไป interpreter ปัจจุบัน หากไม่มี pandas แต่มี JSON ครบจะข้ามการสร้างใหม่
- auth เป็นระบบสาธิตล้วน หากใช้จริงต้องย้ายไปตรวจบน server
- ข้อความไทยบนหน้าจอหลีกเลี่ยง `–`, `=`, `(Now What)` หรือ `AND` กับ `OR` ใช้คำไทยเต็มตามแนวทางของ `write-thai`
- PDF ที่ export เป็น capture ของหน้า จึงขึ้นกับธีมที่เลือกและต้องมีเน็ตเพื่อโหลด jsPDF จาก cdnjs
- ไม่มี SheetJS ในโปรเจกต์นี้ ไฟล์ Excel กับ CSV ฝั่ง export มาจาก `exceljs` ฝั่ง server ทั้งหมด