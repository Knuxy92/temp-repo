# สารบัญกราฟทั้งหมดของ template

เอกสารนี้มีสองภาค ภาคแรกคือ chart library ทั่วไป 18 แบบใน `src/components/charts/library/` ใช้กับข้อมูลอะไรก็ได้ ภาคสองคือกราฟใช้งานจริงของหน้า Dashboard ตัวอย่างปัจจุบัน (แดชบอร์ดยอดขายซูเปอร์มาร์เก็ต)

หน้า gallery ที่แสดงกราฟทั้ง 18 แบบด้วยข้อมูลจำลองถูกนำออกแล้ว เพราะขัดกฎว่าตัวเลขทุกตัวต้องมาจากไฟล์ข้อมูลกลาง ยังเรียกใช้กราฟแต่ละแบบได้โดย import ตรงจาก `src/components/charts/library/`

## ภาค 1 chart library 18 แบบ

ทุก component อยู่ที่ `src/components/charts/library/` แยกไฟล์ละแบบ ชื่อไฟล์ตรงกับชื่อ component วิธีใช้คือ import มาแล้วห่อด้วย `ChartCard` จาก `@/components/charts/Charts`

```tsx
import { ChartCard } from '@/components/charts/Charts'
import { SimpleBarChart } from '@/components/charts/library/SimpleBarChart'

<ChartCard title="ยอดขายต่อภูมิภาค" description="ข้อมูลจาก sales.csv" ariaLabel="กราฟแท่งยอดขาย">
  <SimpleBarChart data={rows} xKey="region" yKey="sales" />
</ChartCard>
```

props ที่ใช้ร่วมกันทั้ง library คือ `data` เป็น `Record<string, unknown>[]`, `height` default 260, `colors` หรือ `color` default มาจาก `CHART_COLORS`, `formatValue` รับ function `(value: number) => string` สำหรับ tick กับ tooltip กราฟที่วาดด้วย SVG เองจะวาดเมื่อความกว้างวัดได้แล้วผ่าน `useMeasure` ใน `shared.ts`

### หมวด Comparison

| Component | props เฉพาะ | ใช้เมื่อไหร่ | ข้อจำกัด |
|---|---|---|---|
| `SimpleBarChart` | `xKey`, `yKey`, `layout` default `horizontal` คือแท่งตั้ง ใส่ `vertical` เพื่อแท่งนอน | เทียบค่าเดียวระหว่างหมวด เช่น ยอดขายต่อภูมิภาค | หมวดเยอะเกิน 30 แล้ว label ชนกัน |
| `GroupedBarChart` | `seriesKeys: string[]` หลายซีรีส์เรียงข้างกัน มี Legend | เทียบหลายซีรีส์ต่อหมวด เช่น ยอดขายแยกช่องทาง | ซีรีส์เกิน 4 อ่านยาก |
| `StackedBarChart` | props เดียวกับ GroupedBarChart แต่ stack กัน | ดูส่วนรวมกับองค์ประกอบพร้อมกัน | เทียบค่ากลาง stack แท่งบนได้ยาก |
| `DumbbellChart` | `startKey`, `endKey`, `colorStart`, `colorEnd` | โชว์การเปลี่ยนแปลงสองค่าต่อแถว เช่น ก่อนกับหลัง | ต้องมีสองค่าต่อแถว ค่าเดียวใช้ไม่ได้ |
| `LollipopChart` | `xKey`, `yKey`, `color` | แทน bar chart เมื่อค่าชิดกันและต้องการจุดเน้น | ไม่เหมาะกับค่าติดลบ |

DumbbellChart กับ LollipopChart ใช้ recharts `ComposedChart` layout `vertical` พร้อม custom `shape` ความสูง default คิดจาก `data.length * 36 + 40` อย่างน้อย 200

### หมวด Trend

| Component | props เฉพาะ | ใช้เมื่อไหร่ | ข้อจำกัด |
|---|---|---|---|
| `TrendLineChart` | `xKey`, `seriesKeys[]` มี Legend | แนวโน้มตามเวลาหลายซีรีส์ | จุดเยอะเกินร้อยควรสุ่มหรือสรุปก่อน |
| `SimpleAreaChart` | `xKey`, `yKey`, `color` | แนวโน้มซีรีส์เดียว เน้นปริมาณรวม | ซีรีส์ซ้อนหลายอันอ่านไม่ได้ |
| `StackedAreaChart` | `xKey`, `seriesKeys[]` | ส่วนแบ่งที่เปลี่ยนไปตามเวลา | ซีรีส์ที่เล็กมากมองไม่เห็น |
| `SlopeChart` | `startKey`, `endKey`, `colorUp` default `#4ecdc4`, `colorDown` default `#f08a8a` | เทียบสองจุดเวลาต่อแถว โชว์ทิศขึ้นลงชัด | เห็นแค่สองจุด ใช้กับช่วงเวลายาวไม่ได้ |

SlopeChart เป็น SVG วาดเอง ไม่ผ่าน recharts ค่าขึ้นใช้สี `colorUp` ค่าลงใช้สี `colorDown`

### หมวด Distribution

| Component | props เฉพาะ | ใช้เมื่อไหร่ | ข้อจำกัด |
|---|---|---|---|
| `HistogramChart` | `values: number[]`, `binCount` default 20 | รูปร่างการกระจายของคอลัมน์ตัวเลข (ข้อมูลขนาดเล็กถึงกลาง) | binCount เยอะไปแท่งจะหยัก |
| `KdePlotChart` | `values: number[]`, `points` default 64 | เส้น density จากข้อมูลเดียวกับ histogram | ข้อมูลน้อยกว่า 2 ค่าไม่วาด |
| `BoxPlotChart` | `xKey`, `yKey` แบบ long format, `whiskerK` default 1.5 | เทียบการกระจายระหว่างกลุ่ม พร้อม outlier | ข้อมูลหลักแสนจุดควรคำนวณ summary จาก Python แล้วใช้รูปแบบ `ClinicalBoxSummaryChart` |
| `ViolinPlotChart` | `xKey`, `yKey` long format, `points` default 48 | เหมือน box plot แต่เห็นรูปร่าง density | ข้อมูลกลุ่มละไม่กี่จุดวาดแล้วหลอกตา |
| `SwarmPlotChart` | `xKey`, `yKey` long format, `radius` default 5 | ดูทุกจุดจริงโดยไม่ทับกัน | จำกัด 400 จุดต่อกลุ่ม เกินจากนั้นตัดออก |
| `ScatterPlotChart` | `xKey`, `yKey`, `logX`, `logY` | ความสัมพันธ์สองตัวแปร | จุดทับกันเยอะให้ใส่ fillOpacity ต่ำหรือสุ่ม |
| `BubbleChart` | `xKey`, `yKey`, `sizeKey` | สามตัวแปรในภาพเดียว ขนาดคือตัวที่สาม | อ่านค่าขนาดตรง ๆ ไม่ได้ ใช้เทียบเชิงสัมพัทธ์ |
| `CorrelationHeatmapChart` | `fields: string[]`, `values: number[][]` จัตุรัส, `positiveColor`, `negativeColor` | ภาพรวม correlation หลายคู่ | ตัวแปรเกิน 12 ตัวตารางแน่นเกิน |
| `PairPlotChart` | `keys: string[]` 2 ถึง 6 ตัว | เห็นทุกคู่ตัวแปรพร้อมกัน เส้นทแยงเป็น histogram | ช่องโตเป็น n² ตัวแปรเยอะแล้วหน้าเว็บหนัก |

### ตัวช่วยใน `src/lib/stats.ts`

library ใช้ function เหล่านี้คำนวณก่อนวาด ทุกตัวเป็น pure function

- `histogramBins(values, binCount)` คืน `{ x0, x1, count }[]`
- `kde(values, points, bandwidth?)` คืน `{ x, density }[]`
- `quantile(values, p)` แบบ interpolation ตรงกับ default ของ pandas
- `pearson(a, b)` กับ `spearman(a, b)` คืน `NaN` เมื่อข้อมูลว่างหรือความแปรปรวนเป็นศูนย์
- `beeswarmLayout(valuesInPixels, radius)` คืน offset x ที่ไม่ให้วงกลมทับกัน

## ภาค 2 กราฟของหน้า Dashboard (`src/components/charts/Charts.tsx`)

รับข้อมูลจาก `overview.json` ที่ `scripts/prepare-data.py` สร้าง ผ่าน `src/pages/DashboardPage.tsx`

| Component | ชนิด | ข้อมูลจาก `overview` | หมายเหตุ |
|---|---|---|---|
| `GroupStatChart` | BarChart แนวนอน | `productLine`, `branch`, `payment` | ยอดขายรวมหรือยอดเฉลี่ยต่อกลุ่ม ใช้ได้ทั้งสี่กราฟบนหน้าภาพรวม |
| `SalesHistogramChart` | BarChart จาก bin ที่คำนวณล่วงหน้า | `salesDistribution` | ยอดขายต่อใบเสร็จพร้อมช่วง quartile |
| `VariableBoxChart` | SVG Boxplot จากสถิติสรุป | `boxByProductLine` | การกระจายยอดขายต่อใบเสร็จแยกตามหมวดสินค้า |
| `QualityAuditChart` | BarChart แนวนอน | `qualityIssues` | สรุปจำนวนแถวติดธง แถวซ้ำ เซลล์ที่กู้คืน และค่าที่นอกขอบ IQR |
| `CorrelationHeatmap` | ตารางความร้อน | `correlation` | เมทริกซ์ของตัวเลขเจ็ดคอลัมน์ สีน้ำเงินบวก ส้มลบ |

ชิ้นส่วนประกอบอื่นของหน้า

- `StatCard`: การ์ด KPI หลักบน `DashboardPage`
- `SummaryPanel`: แผงสรุปตัวเลขจากผลลัพธ์ที่กรองบน `ExplorerPage`
- `FilterBar`: ช่องค้นหากับ chip เลือกหลายค่าต่อมิติ
- `VirtualTable`: ตาราง virtualized พร้อม Sort 3 สถานะ (`asc` → `desc` → `none`) โดยส่ง `sortValue` ในคอลัมน์

## เพิ่มกราฟใหม่

pattern เดียวกับทุกกราฟใน `Charts.tsx` คือ ห่อด้วย `ChartCard` ให้ `title`, `description`, `ariaLabel` และ `table` เพื่อเปิดดูข้อมูลเป็นตารางได้ ใช้ `AXIS_TICK`, `GRID_STROKE`, `TOOLTIP_STYLE`, `CURSOR_FILL`, `CHART_COLORS` เสมอ ใส่ `isAnimationActive={false}` และห้ามพิมพ์ตัวเลขผลลัพธ์จาก dataset ฝังตายตัวใน component ให้คำนวณจาก props ที่ได้จาก payload ทุกจุด
