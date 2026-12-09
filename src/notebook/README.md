# notebook โน้ตบุ๊กสี่เล่ม

แต่ละเล่มทำงานหนึ่งอย่าง อ่านผลจาก `load_analysis()` ที่ pipeline กำหนด

| ไฟล์ | งาน |
|---|---|
| `1_data_prep.ipynb` | เตรียมและทำความสะอาดข้อมูล พร้อมร่องรอยทุกขั้น |
| `2_eda.ipynb` | สำรวจข้อมูลเชิงสถิติและกราฟ |
| `3_communication.ipynb` | สื่อสารผลด้วยกราฟกับตารางที่เหมาะสม |
| `4_eda_insight.ipynb` | สรุป EDA และข้อเห็นแบบอ่านง่าย ใครก็อ่านได้ |

## เรื่องที่ทำให้ Run All ผ่าน

ทุกเล่มมี cell ตั้งต้นที่ทำให้ `import pipeline` ใช้ได้แม้ไม่ได้ติดตั้งแพ็กเกจ โดยหาที่โฟลเดอร์ `src` แล้วสร้างแพ็กเกจชั่วคราวให้ และใช้ `plot_setup()` ที่จัด font ไทยและบันทึกกราฟลง output

## คำสั่งรันและส่งออก

```bash
uv run jupyter nbconvert --to html --execute \
  --ExecutePreprocessor.kernel_name=python3 \
  --output ../Easy_Check/public/notebook/1.html 1_data_prep.ipynb
```

ทำกับเล่ม 2 ถึง 4 ได้เหมือนกัน โดยเปลี่ยนชื่อไฟล์ ผลลัพธ์ HTML ที่ Easy Check อ่านคือ `public/notebook/1.html` ถึง `4.html`

## เล่มที่ต้องเรนเดอร์รูป ต้องตรวจก่อนส่งมอบ

ทุกเล่มที่มีกราฟต้องยืนยันว่าเรนเดอร์รูปติดจริง ก่อนนับว่าเสร็จ ให้รัน execute แบบ inplace แล้วเช็คด้วย `src/scripts/check_notebook_images.py`

```bash
uv run jupyter nbconvert --to notebook --execute --inplace 2_eda.ipynb
uv run python ../scripts/check_notebook_images.py
```

ถ้าขึ้นเซลล์ไหนว่า `no image` หรือ `blank?` ต้องแก้ที่ต้นเหตุ เช่น backend Agg ตัดการแสดงผล แล้วรัน export ใหม่ ห้ามส่งมอบหรืออัปโหลด HTML ถ้ายังไม่ผ่าน `ALL IMAGES OK`