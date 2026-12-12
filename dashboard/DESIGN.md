# Dashboard — Design Specification

สเปกดีไซน์ของแอป Dashboard (Vite + React) บนข้อมูลยอดขายซูเปอร์มาร์เก็ต `supermarket_sales_clean.csv` (`../src/output/supermarket_sales_clean.csv`)
ไฟล์นี้เป็นสัญญาฉบับเดียวของสี ตัวอักษร ระยะ และสเปก component
ถ้าจะเปลี่ยนค่าที่นี่ ต้องแก้ `src/index.css` ให้ตรงกันด้วย

---

## 1. Palette

ธีมเดียว: **monochrome dark** ไม่มี light variant และไม่มีตัวสลับธีม
ทุกสีอ้าง token ใน `src/index.css` ห้ามเขียนค่าสีตรง ๆ ใน component

| Token | Hex | บทบาท |
|---|---|---|
| `--paper` | `#0B0B0C` | พื้นหลังหลักของทุกหน้า |
| `--paper-dim` | `#17171A` | พื้นรอง, skeleton, secondary |
| `--card` | `#121214` | พื้นการ์ด, popover, input |
| `--accent` | `#26262A` | พื้น hover, nav ที่ active |
| `--ink` | `#EDEDED` | ตัวอักษรหลัก |
| `--ink-soft` | `#B8B8BE` | ตัวอักษรรอง, label, caption |
| `--brand` | `#EDEDED` | เส้นขอบเน้น, ไอคอน |
| `--brand-strong` | `#FFFFFF` | ปุ่มหลัก (พื้น), ลิงก์ |
| `--brand-mid` | `#B8B8BE` | เส้นคั่น, ไอคอนไม่เน้น |
| `--brand-accent` | `#D4D4D8` | fill กราฟจาง |
| `--primary` | `#FFFFFF` | พื้นปุ่มหลัก |
| `--primary-foreground` | `#0B0B0C` | ตัวอักษรบนปุ่มหลัก |
| `--on-brand` | `#0B0B0C` | ตัวอักษรบนพื้นขาว |
| `--border` | `white` @14% | เส้นคั่นตกแต่ง |
| `--input` | `white` @34% | ขอบ input/ปุ่ม outline |
| `--danger` | `#E8927A` | ข้อความ error |
| `--success` | `#86C9A4` | ข้อความยืนยัน |

ธีมนี้ไม่มีสี chromatic ยกเว้น `--danger` และ `--success` ที่ต้องแยกความหมาย

### Contrast audit (คำนวณจริงตาม WCAG 2.1)

| คู่สี | Ratio | ใช้ได้กับ |
|---|---|---|
| `ink` บน `paper` | **16.80** | ทุกขนาด (AAA) |
| `ink` บน `card` | **15.98** | ทุกขนาด (AAA) |
| `ink-soft` บน `paper` | **9.97** | ทุกขนาด (AAA) |
| `ink-soft` บน `card` | **9.48** | ทุกขนาด (AAA) |
| `primary-foreground` บน `primary` | **19.67** | ปุ่มหลัก (AAA) |
| `ink` บน `accent` (nav active) | **12.88** | ทุกขนาด (AAA) |
| `danger` บน `paper` | **8.27** | ข้อความ error (AAA) |
| `success` บน `paper` | **8.06** | ข้อความยืนยัน (AAA) |
| `input` border (`white` 34%) | **3.04** | ผ่าน WCAG 1.4.11 (non-text ≥3:1) |
| `border` (`white` 14%) | 1.43 | **ใช้เป็นเส้นตกแต่งเท่านั้น** ห้ามใช้เป็นขอบ component |

**กฎที่บังคับ**

- ตัวอักษรทุกตัวใช้ `ink` หรือ `ink-soft` เท่านั้น
- ขอบที่บอกขอบเขต component (input, ปุ่ม outline) ต้องใช้ `--input` ขึ้นไป — `--border` จางเกิน 3:1
- ปุ่มหลักพื้นขาว ตัวอักษรดำเสมอ (`text-primary-foreground`)
- ห้ามใช้ `text-white` ตรง ๆ ให้ใช้ `text-on-brand` หรือ `text-primary-foreground`

---

## 2. Typography

ฟอนต์ **Prompt** เป็นฟอนต์หลักทั้งไทยและละติน ใช้กับทุกอย่างรวมถึงตัวเลข
**DejaVu Sans Mono** ใช้เฉพาะข้อความ CSV ดิบในหน้า Rows

ไฟล์ฟอนต์คัดลอกจาก `slide/public/fonts/` มาที่ `Dashboard/public/fonts/`

| น้ำหนัก | ไฟล์ | ใช้กับ |
|---|---|---|
| 300 | `Prompt-Regular.ttf` | ตัวเลข KPI ขนาดใหญ่ |
| 400 | `Prompt-Regular.ttf` | เนื้อหา, ตาราง |
| 500 | `Prompt-Regular.ttf` | label, ปุ่ม |
| 600 | `Prompt-SemiBold.ttf` | หัวข้อการ์ด, หัวตาราง |
| 700 | `Prompt-Black.ttf` | หัวข้อหน้า, โลโก้ |

**กฎ `@font-face`:** ประกาศหนึ่งน้ำหนักต่อหนึ่ง rule ห้ามใช้ range เช่น `300 500`
เพราะจะทำให้ `font-weight: 500` ไปหยิบไฟล์ SemiBold และตัวอักษรหนาเกินจริง
(บทเรียนจาก `slide/src/styles/tokens.css`)

| Token | Size / Line-height | ใช้กับ |
|---|---|---|
| `--text-display` | 36px / 1.2 | ตัวเลข KPI หลัก |
| `--text-h1` | 28px / 1.3 | หัวข้อหน้า |
| `--text-h2` | 20px / 1.4 | หัวข้อการ์ด |
| `--text-body` | 15px / 1.6 | เนื้อหา |
| `--text-sm` | 14px / 1.5 | ตาราง, label |
| `--text-xs` | 13px / 1.5 | caption, helper text |
| `--text-micro` | 12px / 1.4 | badge, เลขบรรทัด |

ตัวเลขทุกตัวที่อยู่ในตารางหรือการ์ดสถิติใช้ `font-variant-numeric: tabular-nums`
เพื่อไม่ให้ความกว้างเปลี่ยนตอนค่าเปลี่ยน

---

## 3. Spacing, radius, elevation

**Spacing** ฐาน 4px: `4 8 12 16 20 24 32 40 48 64`
ใช้ผ่าน utility ของ Tailwind (`gap-4`, `p-6`) ไม่สร้าง token ซ้ำ

| Token | ค่า | ใช้กับ |
|---|---|---|
| `--radius-card` | 10px | การ์ด, panel, modal |
| `--radius-control` | 8px | ปุ่ม, input, select |
| `--radius-pill` | 999px | badge, filter chip |

**Elevation** — ดีไซน์แบนเป็นหลัก ความลึกมาจากเส้น hairline ไม่ใช่เงา

- การ์ดปกติ: `1px solid rgb(116 155 194 / 0.28)` ไม่มีเงา
- การ์ด hover: เส้นขอบเข้มขึ้นเป็น `rgb(70 130 169 / 0.45)`
- Popover / dropdown / sheet: `0 8px 24px rgb(29 58 79 / 0.12)` (เงาเฉพาะ layer ลอย)

---

## 4. Components

### Card
- พื้น `card` (`#121214`), ขอบ hairline `border`, radius 10px, padding 20px
- หัวการ์ด: `h2` 600 สี `ink` + คำอธิบาย `xs` สี `ink-soft`
- การ์ดกราฟสูงคงที่ 300px เพื่อไม่ให้ layout กระโดดตอนข้อมูลเปลี่ยน

### StatCard
- พื้น `card`, ไม่มีแถบสีที่ขอบ — ตัวเลขขนาด `display` เป็นตัวนำสายตาหลัก
- Label `xs` 500 สี `ink-soft`, ค่า `display` 300 สี `ink`, หน่วย `sm` สี `ink-soft`
- Hint แยกด้วยเส้น hairline ด้านบน ไม่ใช่กล่องซ้อน
- ค่าเป็น `tabular-nums` และ format ด้วย `lib/format.js`

### Button
- primary: พื้น `primary-strong`, ตัวอักษร `white`, สูง 40px, radius 8px
- secondary: พื้นโปร่ง, ขอบ `mid`, ตัวอักษร `ink`
- ghost: ไม่มีขอบ, hover พื้น `accent` @ 25%
- focus: `outline: 2px solid var(--primary)` + `outline-offset: 2px` ทุก variant
- disabled: opacity 0.5, `cursor: not-allowed`, ไม่มี hover

### Input / Select
- สูง **44px**, พื้น `card`, ขอบ `input`, radius 8px, ตัวอักษร `sm`
- label ใช้ `sm` น้ำหนัก 500 สี `ink` (ไม่ใช่ `xs` เพื่อให้อ่านง่ายขึ้น)
- placeholder สี `ink-soft`
- focus: ขอบ `primary` + ring `primary` @ 20%
- error: ขอบ `danger` + ข้อความ `danger` ใต้ช่อง

### Link
- สี `brand-strong`, น้ำหนัก 500, **ขีดเส้นใต้** หนา 1px offset 3px
- เส้นใต้จาง 45% และเข้มเต็มเมื่อ hover พร้อมเปลี่ยนสีเป็น `brand`
- ใช้กับ "ลืมรหัสผ่าน?" และลิงก์เนื้อหาทั่วไป ห้ามทำลิงก์ที่ไม่มีเส้นใต้ในเนื้อหา

### Slider (custom, ใช้ทั้งแอป)
ห้ามใช้ `<input type="range">` ของเบราว์เซอร์ — ใช้ `components/ui/slider.tsx`

- รางสูง 6px (`h-1.5`), radius pill, สี `track` (`#3A3A40`), เยื้องขอบ 8px (`mx-2`) เพื่อไม่ให้ thumb ถูกตัด
- ส่วนที่เลือกแล้ว: พื้น `brand-strong` (ขาว)
- Thumb: 16px, พื้น `background`, ขอบ 2px `brand-strong`, hover ขยาย 1.1 เท่า
- `role="slider"` + `aria-valuemin` / `aria-valuemax` / `aria-valuenow` / `aria-valuetext`
- คีย์บอร์ด: ลูกศร ±1 step, PageUp/PageDown ±10 step, Home/End ไปหัวท้าย
- ลากด้วย pointer capture จึงลากต่อเนื่องได้แม้ออกนอก track
- touch-action: none เพื่อไม่ให้ scroll ทับตอนลากบนมือถือ

### FilterChip (multi-select)
- ปกติ: พื้น `card`, ขอบ `border`
- เลือกแล้ว: พื้น `brand-accent`, ขอบ `brand`, ตัวอักษร `ink`
- สูง 26px, radius pill, ตัวอักษร `micro`
- **ทุกมิติเป็น multi-select** ทั้งปี สถานะ หมวด และประเทศ — `Filters` เก็บเป็น array ต่อมิติ
  ค่าที่เลือกในมิติเดียวกันรวมแบบ OR ส่วนต่างมิติรวมแบบ AND และ array ว่างหมายถึงใช้ทุกค่า
- **ห้ามใส่ max-height หรือ overflow ในกลุ่ม chip** — ต้องแสดงครบทุกค่าโดยไม่ต้องเลื่อน กลุ่มที่ยาวมากให้พับด้วย `<details>` ไม่ใช่ scroll ภายใน
- label แสดง `เลือก N จาก M` เมื่อมีค่าเลือก และแสดงปุ่ม `ล้าง` เฉพาะมิติที่มีค่าเลือก
- `onChange` รับ updater function ไม่ใช่ object สำเร็จรูป เพราะผู้ใช้คลิกหลาย chip ติดกันได้
  ถ้าอ่าน state จาก closure จะทำให้ค่าที่เพิ่งเลือกหายไป

### Scrollbar (custom, global)
ประกาศครั้งเดียวใน `@layer base` ของ `index.css` มีผลทุก container ที่เลื่อนได้

- กว้าง/สูง 12px, track โปร่งใส (`transparent`)
- Thumb: `--scrollbar-thumb` (`#52525A`), radius pill, `border: 4px solid transparent` + `background-clip: content-box` จึงดูเพรียว 4px
- Hover: `--scrollbar-thumb-hover` (`#6A6A72`)
- `scrollbar-width: thin` + `scrollbar-color` สำหรับ Firefox
- `min-height: 32px` กัน thumb หายไปเมื่อเนื้อหายาวมาก
- Container ที่มี scrollbar ใช้ `[scrollbar-gutter:stable]` เพื่อไม่ให้เนื้อหากระตุกตอน scrollbar โผล่/หาย

### DataTable
- หัวตาราง: พื้น `paper-dim`, ตัวอักษร `xs` 600 สี `ink`, sticky top
- แถวสูง 32px, เส้นคั่นล่าง `mid` @ 15%
- แถวคู่พื้น `paper` @ 40% เพื่อการกวาดสายตา
- hover แถว: พื้น `accent` @ 18%
- ตัวเลขชิดขวา `tabular-nums`, ข้อความชิดซ้าย
- คอลัมน์แรก sticky left พร้อมเงาแบ่งบาง ๆ

### Skeleton
- พื้น `paper-dim`, radius 6px, shimmer ไล่จากซ้ายไปขวา 1.4s
- ใช้กับตาราง (12 แถวจำลอง), SummaryPanel (6 บล็อก), KPI และการ์ดกราฟ
- Skeleton ของ Dashboard ต้องจองพื้นที่เท่าของจริง เพื่อไม่ให้ layout กระโดดตอนข้อมูลมาถึง
  KPI สูง 128px, การ์ดกราฟสูง 369px (วัดจากของจริงที่ 1440px)
- แสดงเฉพาะตอนโหลด dataset ครั้งแรกเท่านั้น การกรองเห็นผลทันที ไม่มีการจำลอง latency
- `prefers-reduced-motion: reduce` → หยุด shimmer เหลือพื้นนิ่ง

### Export
- หน้า Explorer มีปุ่ม "ส่งออกผลลัพธ์" ที่ toolbar ขวา เขียน CSV จากผลลัพธ์ที่กรองแล้ว 14 คอลัมน์ตามต้นฉบับ
- หน้า Rows มีปุ่ม "ดาวน์โหลด CSV" ที่ toolbar ขวา ส่งไฟล์ต้นฉบับทั้งไฟล์ไม่ผ่านการ serialize ใหม่
- ปุ่มทั้งสองเป็น `outline` size `sm` มีไอคอน `Download` และ disabled เมื่อไม่มีข้อมูลให้ส่งออก

### EmptyState
- ไอคอน `mid` 32px, หัวข้อ `h2` สี `ink`, คำอธิบาย `sm` สี `ink-soft`
- ปุ่ม "ล้างตัวกรอง" เป็น secondary

### Badge
- สูง 22px, radius pill, ตัวอักษร `micro` 500
- variant: neutral (`paper-dim` / `ink`), accent (`accent` / `ink`), outline (ขอบ `mid` / `ink-soft`)

---

## 5. Chart palette

กราฟในหน้าภาพรวมใช้ **สีเต็ม** เพื่อให้อ่านง่ายบนพื้นดำ ไม่ใช่ขาวดำ
ลำดับสีคงที่ ใช้ซ้ำตามลำดับนี้เสมอ

| Token | Hex | ใช้กับ | Contrast บน `#0B0B0C` |
|---|---|---|---|
| `--chart-1` | `#4ECDC4` | series หลัก (area, bar แรก) | 10.17 |
| `--chart-2` | `#6BB6E8` | series รอง | 8.88 |
| `--chart-3` | `#A78BFA` | series ที่สาม | 7.23 |
| `--chart-4` | `#E8B87A` | series ที่สี่ | 10.84 |
| `--chart-5` | `#F08A8A` | series ที่ห้า | 8.16 |

ทุกสีผ่านเกณฑ์ non-text contrast (≥3:1) อย่างมาก และผ่าน 4.5:1 ทั้งหมดด้วย

**กฎกราฟ**

- กริดแนวนอนเท่านั้น เส้น `mid` @ 20%, ไม่มีเส้นแนวตั้ง
- แกนไม่มีเส้นแกน (axisLine false), tick ตัวอักษร `micro` สี `ink-soft`
- tooltip พื้น `card`, ขอบ `border`, radius 8px, ตัวเลข `tabular-nums`
- legend อยู่ใต้กราฟ ตัวอักษร `xs`
- ห้ามใช้สีแดง/เขียวในกราฟ เพราะชุดข้อมูลไม่มีนัย "ดี/แย่"
- กราฟทุกตัวต้องมี `aria-label` และตารางข้อมูลสำรองสำหรับ screen reader

**การจับคู่กราฟกับสี**

| กราฟ | ชนิด | สี |
|---|---|---|
| Top 10 ช่องตาม subscribers | bar แนวนอน | `chart-1` |
| Top 10 ช่องตามยอดวิว | bar แนวนอน | `chart-3` |
| จำนวนช่องต่อ category | bar แนวนอน | `chart-2` |
| ยอดวิวเฉลี่ยต่อ category | bar แนวนอน | `chart-4` |
| Top 5 ประเทศ | bar แนวนอน | `chart-5` |
| สัดส่วน channel_type | bar แนวนอน | `chart-2` |
| Top 10 views ต่อ upload | bar แนวนอน | `chart-1` |
| subscribers กับยอดวิว | scatter log-log | `chart-2` จาง |
| subscribers และยอดวิวตามช่วง uploads | composed (bar + line) | `chart-1` แท่ง + `chart-4` เส้น |
| Correlation heatmap | ตารางสี | เขียว (`chart-1`) ทิศบวก แดง (`chart-5`) ทิศลบ |

กราฟที่เทียบสองกลุ่มต้องใช้ `chart-5` กับ `chart-1` คู่กันเสมอ เพื่อให้อ่านความหมาย "แย่กว่า/ดีกว่า" ได้จากสี
กราฟกลุ่มเดียวใช้สีเดียว ไม่ไล่สีตามค่า เพราะไม่ได้สื่ออันดับ
ข้อยกเว้นคือ heatmap สองตัว ซึ่งความเข้มของสีคือค่าที่ต้องอ่าน จึงไล่ตามค่าจริง

---

## 6. Motion

| องค์ประกอบ | ระยะเวลา | easing |
|---|---|---|
| hover / focus | 150ms | ease-out |
| เปิด-ปิด panel, sidebar | 200ms | ease-out |
| skeleton shimmer | 1400ms | linear, วนซ้ำ |
| เปลี่ยนหน้า (fade) | 180ms | ease-out |

`@media (prefers-reduced-motion: reduce)` ปิด transition และ animation ทั้งหมด
เหลือเฉพาะการเปลี่ยนสีแบบทันที

---

## 7. Layout และ responsive

- Sidebar กว้าง 232px, sticky เต็มความสูง, พื้น `card`, ขอบขวา hairline
- Topbar สูง 64px, sticky, พื้น `paper` @ 85% + backdrop blur, ขอบล่าง hairline
- เนื้อหาหลัก padding 24px, กว้างสูงสุด 1440px
- ต่ำกว่า `lg` (1024px): sidebar ยุบเป็น Sheet เปิดจากปุ่ม hamburger ใน topbar
- ต่ำกว่า `md` (768px): KPI เรียงเป็น 1 คอลัมน์, กราฟเต็มความกว้าง, SummaryPanel ย้ายไปใต้ตาราง
- ตารางข้อมูลเลื่อนแนวนอนได้เสมอ ไม่บีบคอลัมน์ให้แคบ

**Breakpoints:** `sm 640` · `md 768` · `lg 1024` · `xl 1280` (ค่าเริ่มต้น Tailwind)

---

## 8. หน้าทั้งหมด

| Route | หน้า | หน้าที่ |
|---|---|---|
| `/login` | Login | เข้าสู่ระบบด้วย demo credentials |
| `/` | Dashboard | KPI 4 ใบ + กราฟ 9 ตัว |
| `/explorer` | Data Explorer | ค้นหา/กรอง + สรุปผล + ส่งออกผลลัพธ์เป็น CSV |
| `/rows` | Rows | ข้อมูลดิบทั้งหมด 995 แถว เลื่อนได้ไม่กระตุก พร้อมดาวน์โหลด CSV |

ทุก route ที่ไม่ตรงและไม่ได้ล็อกอิน → เด้งไป `/login`
ล็อกอินแล้วเข้า `/login` → เด้งไป `/`

### Login layout

หน้า login เป็น **ฟอร์มคอลัมน์เดียวกลางจอ** ไม่มี split panel และไม่มีแผงการตลาด

- พื้นหลังทั้งหน้าใช้ธีมหลักของแอป (`--paper` `#0B0B0C`) — ดำสนิท ไม่มีสีอื่น
- `header` ซ้ายบน: ไอคอน + ชื่อแอป ขนาด `sm`
- `main` กลางจอ: ฟอร์มกว้างสูงสุด 360px ประกอบด้วย h1 26px · subtitle · 2 ช่อง input · จดจำฉัน/ลืมรหัสผ่าน · ปุ่ม submit
- ใต้เส้นคั่น: credential สาธิต (ซ้าย) + ลิงก์ "ใช้บัญชีนี้" (ขวา) — ไม่ใช่การ์ด ไม่มีกล่อง
- `footer` ล่าง: ตัวเลขชุดข้อมูลจริงจาก `meta.json` · เครดิตไฟล์
- ไม่มี KPI card, bullet list, grid texture, หรือ gradient ใด ๆ
- ไม่มี scope พิเศษ ไม่มีตัวสลับธีม — ธีมเดียวทั้งแอป

---|---|---|
| `--ink` | `#EDEDED` | 16.80 |
| `--ink-soft` | `#B8B8BE` | 9.97 |
| `--card` | `#121214` | — |
| `--primary` | `#FFFFFF` (พื้นปุ่ม) | 19.67 กับตัวอักษรดำ |
| `--border` | `white` @14% | 1.43 (เส้นคั่นตกแต่ง) |
| `--input` | `white` @34% | **3.04** (ผ่าน WCAG 1.4.11) |
| `--danger` | `#E8927A` | 8.27 |

เส้นขอบ input ต้องใช้ white 34% ขึ้นไป — ที่ 28% ได้เพียง 2.40 ซึ่งตกเกณฑ์ 3:1 ของ non-text contrast

ไม่มีสี chromatic ในธีมนี้เลย ยกเว้น `--danger` และ `--success` ที่ยังต้องแยกความหมาย error/สำเร็จ

### สีบนพื้นแบรนด์

`--on-brand` เปลี่ยนตามธีม เพราะ `brand` ต่างกันคนละความสว่าง:

| โหมด | `--brand` | `--on-brand` | Ratio |
|---|---|---|---|
| สว่าง | `#4682A9` | `#FFFFFF` | 4.18:1 (AA large) |
| มืด | `#6FA8D0` | `#0F1E28` | 6.62:1 (AA) |

ใช้ `text-on-brand` ทุกที่ที่วางตัวอักษรบนพื้น `bg-brand` — ห้ามใช้ `text-white` ตรง ๆ

---

## 9. ข้อจำกัดด้านความปลอดภัย

แอปนี้เป็น static SPA ไม่มี backend
`demo` / `dashboard123` ถูกฝังอยู่ใน bundle ฝั่ง client ทั้งหมด ใครเปิด DevTools ก็เห็น
ใช้เพื่อสาธิตเท่านั้น **ห้ามใช้เป็นระบบยืนยันตัวตนจริง**

หน้า Login แสดงรหัสผ่านตรง ๆ โดยเจตนา เพราะเป็นงาน demo/พอร์ตโฟลิโอ
ก่อนนำขึ้น production ต้องทำอย่างน้อยหนึ่งข้อ:

1. ลบกล่อง "บัญชีสาธิต" และค่าคงที่ `DEMO_CREDENTIALS` ออกจาก `src/lib/config.ts`
2. ย้ายการตรวจสอบไปที่ API ฝั่ง server พร้อม hash รหัสผ่าน (argon2 หรือ bcrypt)
3. เปลี่ยนไปใช้ identity provider (OAuth/OIDC) แทนการกรอกรหัสเอง

ถ้าต้องการของจริงต้องมี API ฝั่ง server และย้ายการตรวจสอบไปที่นั่น

ข้อมูลชุดนี้เป็นข้อมูลใบเสร็จซูเปอร์มาร์เก็ต (`supermarket_sales_clean.csv`) ไม่มีข้อมูลระบุตัวบุคคล ใช้เพื่อการนำเสนอและสาธิตการวิเคราะห์ยอดขาย

### การ deploy

Deep link อย่าง `/explorer` หรือ `/rows` ต้องมี SPA rewrite ใน `vercel.json` ไม่งั้นเปิดหรือ refresh ตรง ๆ จะได้ 404
`public/data/` ถูกสร้างด้วย `bun run data` จาก `../src/output/supermarket_sales_clean.csv` เพื่อทำให้ build และ deploy แบบ static SPA ได้ทันที
ค่าที่ดูคล้ายความลับยังมีเพียง `DEMO_CREDENTIALS` ตัวเดียว และยังอยู่ฝั่ง client เหมือนเดิม
