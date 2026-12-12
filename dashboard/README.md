# แดชบอร์ดยอดขายซูเปอร์มาร์เก็ต

แดชบอร์ดวิเคราะห์ยอดขายและพฤติกรรมลูกค้าจากใบเสร็จซูเปอร์มาร์เก็ต 1,000 ใบ
สร้างด้วย Vite + React + TypeScript และจัดการแพ็กเกจด้วย Bun สเปกดีไซน์ทั้งหมดอยู่ใน [DESIGN.md](./DESIGN.md)

## ข้อมูล

อ่านจาก `../src/output/supermarket_sales_clean.csv` ซึ่งสร้างด้วย `uv run python -m pipeline` จากรากโปรเจกต์ ไฟล์นี้เป็นไฟล์เดียวกับที่โน้ตบุ๊กและสไลด์ใช้ ตัวเลขจึงตรงกันทุกส่วน

## โครงสร้าง

```text
scripts/prepare-data.py      อ่าน supermarket_sales_clean.csv -> public/data/{overview.json, records.json, supermarket_sales_clean.csv, meta.json}
scripts/run-prepare-data.py  เลือก Python ที่มี pandas แล้วเรียก prepare-data.py
src/lib/schema.ts            type ของ payload ทุกไฟล์
src/lib/filters.ts           แปลงแถวเป็น record, ตัวกรอง, สรุป, สถิติของ Explorer
src/lib/format.ts            จัดรูปตัวเลข วันเวลา และขนาดไฟล์
src/lib/config.ts            ชื่อแอป endpoint ป้ายกำกับภาษาไทย เมนู และค่าคงที่ของ UI
src/components/layout/       AppShell Sidebar (ซ่อน/เปิดได้บน iPad/Desktop) และ Topbar พร้อม Breadcrumb
src/components/charts/       กราฟหลักของหน้าภาพรวมยอดขายและหน้าสำรวจรายใบเสร็จ
src/pages/DashboardPage.tsx  ภาพรวม KPI 4 ใบ กราฟหลายชุด และแหล่งข้อมูล
src/pages/ExplorerPage.tsx   ตัวกรองหลายมิติ ตารางหรือกราฟ และสรุปกลุ่มที่เลือก
```

## คำสั่ง

```bash
bun install
bun run dev      # prepare-data แล้วเปิด dev server
bun run build    # prepare-data แล้ว type-check + build
bun run lint
bun run preview
```

`prepare-data.py` ต้องใช้ pandas ถ้า `python3` ของเครื่องไม่มี ให้รันด้วย venv ของ repo
`scripts/run-prepare-data.py` จะหา `.venv` ที่ repo root (`../.venv`) ให้อัตโนมัติ

## สัญญาข้อมูล

```text
../src/output/supermarket_sales_clean.csv
  -> scripts/prepare-data.py
     public/data/overview.json                 ตัวเลข aggregate ทุกตัวที่ Dashboard ใช้
     public/data/records.json                  { dictionary, rows } สำหรับกรองและตาราง
     public/data/supermarket_sales_clean.csv   สำเนาสำหรับหน้าข้อมูลดิบและปุ่มดาวน์โหลด
     public/data/meta.json                     { source, rowCount, csvBytes, bytes }
```

`records.json` เก็บค่าข้อความที่ใช้ซ้ำ (`branch`, `city`, `customerType`, `gender`, `productLine`, `payment`) เป็น dictionary และเก็บแถวเป็นอาร์เรย์เรียงตามลำดับคอลัมน์ที่กำหนดใน `src/lib/surveyColumns.ts`
แล้วแถวเก็บเป็น index แต่ละแถวมี 19 ฟิลด์ เรียงตาม `SaleRecord` ใน `src/lib/schema.ts`

## กติกาของโดเมน

- ทุกค่าที่แสดงคำนวณจาก payload จริง ไม่มีตัวเลขสถิติฝังตายตัวใน component
- หน่วยเงินแสดงเป็น `หน่วยเงินตามต้นทาง` เพราะชุดข้อมูลไม่ระบุสกุลเงิน
- แถวทั้ง 1,000 แถวคงอยู่ครบ ไม่มีการตัดแถวซ้ำหรือเติมค่า และไม่มีแถวที่ติดธงคุณภาพ (`issue_flag` เป็น False ทุกแถว)
- 36 ช่องการเงินที่หลุดขอบ IQR ใน 9 ใบเสร็จเป็นยอดขายใหญ่จริง เก็บไว้ตามการตัดสินใจในขั้นทำความสะอาด
- ตัวกรองทุกมิติเป็น multi-select: ค่าที่เลือกในมิติเดียวกันรวมแบบ OR ต่างมิติรวมแบบ AND ส่วน `flaggedOnly` เป็น AND แยกต่างหาก
- `gross margin percentage` คงที่ทุกแถว จึงไม่ใช้คำนวณความสัมพันธ์
