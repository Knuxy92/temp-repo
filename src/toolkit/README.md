# toolkit

กล่องเครื่องมือ clean ข้อมูลตารางด้วย pandas ที่ไม่ผูกกับ dataset ใด ใช้ซ้ำได้กับทุกงาน

หลักการ ทุกฟังก์ชันรับ `Series` หรือ `DataFrame` พร้อมชื่อคอลัมน์เป็น argument แล้วคืน mask, Series ใหม่ หรือตารางรายงาน ไม่ mutate ของเดิม และไม่ hardcode ชื่อคอลัมน์ การตัดสินใจเรื่องลบหรือเติมเป็นของคนเรียก

ใช้ dependency เดิมของ repo คือ pandas กับ numpy เท่านั้น

## ใช้

```python
import pandas as pd
from toolkit import profile, missing_report, iqr_mask, to_numeric_safe
from toolkit import email_mask, phone_normalize, date_string_mask, Reconciler

df = pd.read_csv("my_data.csv")

profile(df)                       # ตารางสรุปทุกคอลัมน์ dtype missing nunique top
missing_report(df)                # คอลัมน์ไหนว่างเท่าไร เรียงมากไปน้อย

# outliers คืน mask อย่างเดียว ตัดหรือเก็บเป็นธงค่อยตัดสินใจ
outliers = iqr_mask(df["price"])
df.loc[outliers]                  # ดูก่อน

# แปลงชนิดพร้อมรู้แถวพัง
values, failed = to_numeric_safe(df["price"])
df.loc[failed]                    # แถวที่แปลงเป็นตัวเลขไม่ได้

# regex validators
df["email_ok"] = email_mask(df["email"])
df["phone_std"] = phone_normalize(df["phone"])   # จัดเป็น 0XXXXXXXXX เสียเป็น NA
df["date_ok"] = date_string_mask(df["date"])     # ตามรูปใน DEFAULT_DATE_FORMATS

# กระทบยอดทุกขั้นตอน clean
rec = Reconciler(df, name="my_data")
df2 = df.drop_duplicates()
rec.check("drop dup", df2)
rec.report()                      # ตาราง rows/delta ต่อขั้นตอน
rec.save("cleaning_log.csv")
```

## โมดูล

| โมดูล | มีอะไร |
|---|---|
| `profile.py` | `profile(df)` สรุปทุกคอลัมน์ในตารางเดียว |
| `missing.py` | `missing_report` `missing_mask` (จับข้อความว่างเปล่าด้วย) `fill_unknown` |
| `outliers.py` | `iqr_bounds` `iqr_mask` `zscore_mask` คืน mask ล้วน |
| `textclean.py` | `strip_all` `collapse_spaces` `normalize_unicode` `remove_replacement_char` (U+FFFD) `flag_corrupt_text` |
| `coerce.py` | `to_numeric_safe` `to_datetime_safe` คืน (ค่า, mask แถวพัง) |
| `duplicates.py` | `duplicate_mask` (mark ทั้งกลุ่ม) `dup_report` |
| `reconcile.py` | `Reconciler` บันทึกยอดก่อนหลังทีละขั้น รายงาน + save CSV |
| `dictionary.py` | `build_dictionary(df, notes)` ร่าง data dictionary เดา type ให้ |
| `validators/` | `email_mask` `extract_domain` `phone_mask` `phone_normalize` `url_mask` `date_string_mask` |

เบอร์ไทยใน validators รับมือถือ `0[689]` 9 ตัวหลัง 0 กับบ้าน `0[2-7]` 8 ตัวหลัง 0 รูปที่มีขีด ช่องว่าง วงเล็บ และ `+66`/`0066` ได้หมด `phone_normalize` จัดเป็นเลขติดกัน 10 ตัวขึ้นต้น 0

## ตรวจ

```bash
python toolkit/verify.py
```

สร้างข้อมูลจำลองที่มีของสกปรกครบ แล้ว assert ทุกฟังก์ชัน ผ่านหมดจะพิมพ์ `ALL PASS`

## ใช้กับ dataset ใหม่ (Template)

โปรเจกต์นี้เป็นแม่แบบที่ใช้ toolkit เป็นแกนกลาง การเปลี่ยน dataset ใหม่ไม่ต้องแก้โค้ด clean ต่อ ทำแค่นี้

1. **แก้ config เดียว** — `src/pipeline/config.py` ตั้ง path, schema, domains, และชื่อคอลัมน์ของสมการยอด (`EQUATION_COLUMNS`) ให้ตรง dataset ใหม่
2. **วาง CSV** — ไฟล์ดิบที่ `RAW_PATH` แล้วรัน `uv run python -m pipeline` (ผลลัพธ์ byte-stable มี `verify_reproducible()` ยืนยัน)
3. **รันโน้ตบุ๊ก** — `src/notebook/1..4` อ่านผลจาก `load_analysis()` ที่ config กำหนด
4. **ส่งออก** — `uv run python src/scripts/export_deck_json.py` (slides) และ `src/scripts/export_notebooks.py` (HTML)
5. **บิลด์เว็บ** — `cd Easy_Check && bun run build`

ถ้า dataset ใหม่มีฟีเจอร์ที่ toolkit ยังไม่มี (เช่น validator ชนิดอื่น) เพิ่มโมดูลใหม่ใน `src/toolkit/` แล้ว re-export ใน `__init__.py` ตามแบบเดิม ห้าม hardcode ชื่อคอลัมน์ในฟังก์ชัน toolkit
