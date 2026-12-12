# scripts สคริปต์ประกอบงาน

รวมสคริปต์ที่สร้างโน้ตบุ๊ก ส่งออก และตรวจสอบ ทำงานจากรูทโปรเจกต์ด้วย `uv run python src/scripts/<ไฟล์>` เว้นแต่ระบุต่างหาก

## สร้างโน้ตบุ๊ก

| ไฟล์ | หน้าที่ |
|---|---|
| `generate_all.py` | สร้างโน้ตบุ๊กทั้งหมดผ่าน builder ทุกเล่ม |
| `build_notebooks.py` | ตัวช่วยสร้างโน้ตบุ๊ก พร้อมรายชื่อเล่มใน TITLES |
| `builders_1.py` `builders_2.py` `builders_3.py` | สร้างเนื้อในโน้ตบุ๊กเล่มที่ 1 ถึง 3 |
| `build_notebook_4.py` | สร้างโน้ตบุ๊กสรุป EDA เล่มที่ 4 |

## ส่งออกและตรวจ

| ไฟล์ | หน้าที่ |
|---|---|
| `export_notebooks.py` | รันโน้ตบุ๊กแล้ว export เป็น HTML ลง Easy_Check/public/notebook |
| `check_notebook_images.py` | เช็คว่าเซลล์ที่วาดกราฟเรนเดอร์รูปติดจริง ไม่มีรูปว่าง |
| `export_deck_json.py` | สร้างไฟล์ข้อมูลกลาง slides/src/data/deck.json จาก src/output |
| `verify_deck.py` | ตรวจว่าสไลด์ไม่หลุดจากผลลัพธ์ ไฟล์ครบ deck.json byte เท่าเดิม ตัวเลขบนสไลด์มีใน deck.json |
| `build_reports.py` | สร้างรายงาน Markdown ใน src/report จากข้อมูลที่วิเคราะห์แล้ว |

## ลำดับที่แนะนำ

```bash
uv run python -m pipeline              # ทำความสะอาด
uv run python src/scripts/generate_all.py        # สร้างโน้ตบุ๊ก
uv run python src/scripts/export_notebooks.py    # export HTML
uv run python src/scripts/check_notebook_images.py  # เช็ครับ เรนเดอร์
uv run python src/scripts/export_deck_json.py    # สร้าง deck.json
```

หลัง export โน้ตบุ๊กที่มีกราฟ ต้องรัน `check_notebook_images.py` ทุกครั้ง ห้ามข้าม