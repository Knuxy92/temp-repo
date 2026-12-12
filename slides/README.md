# slides สไลด์ 41 หน้า

สไลด์ Astro ที่เลื่อนลงมาหน้าเดียว ดึงตัวเลขจากไฟล์ JSON กลางเท่านั้น รายละเอียดกับกฎทั้งหมดอยู่ใน [TEMPLATE.md](TEMPLATE.md)

## สรุปสั้น

- หน้าสไลด์อยู่ใน `src/components/slides/Slide01.astro` ถึง `Slide41.astro` หนึ่งสไลด์ต่อหนึ่งไฟล์
- ไฟล์ข้อมูลกลางคือ `src/data/deck.json` สร้างด้วย `uv run python ../src/scripts/export_deck_json.py` จากรูทโปรเจกต์
- CSS เดียวคือ `src/styles/app.css` ห้ามใส่ `<style>` ใน component
- กราฟอยู่ใน `src/components/charts` ใช้ธีมจาก `theme.ts`
- ส่งออก PDF กับ PPTX ด้วย `python scripts/export_deck.py` ผลลัพธ์ใน `out/`

## คำสั่งที่ใช้บ่อย

```bash
bun install
bun run data
bun run build
bun run check
bun run verify
```

กฎสำคัญคือตัวเลขห้ามพิมพ์เองให้อ่านจาก deck.json ทั้งหมด