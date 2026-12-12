import { memo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_COLORS, MONEY_UNIT } from '@/lib/config'
import { formatNumber } from '@/lib/format'
import type {
  CorrelationMatrix,
  GroupStat,
  HourPoint,
  QualityIssue,
  SalesDistribution,
  VariableBoxplot,
} from '@/lib/schema'
import { cn } from '@/lib/utils'
import {
  AXIS_TICK,
  CURSOR_FILL,
  GRID_STROKE,
  HIGHLIGHT_BAR,
  MUTED_BAR,
  PRIMARY_BAR,
  TOOLTIP_STYLE,
  useMeasure,
} from './library/shared'

const ROW_HEIGHT_PER_BAR = 30
const MIN_CHART_HEIGHT = 220
const MAX_CHART_HEIGHT = 540

export interface ChartTable {
  caption: string
  headers: string[]
  rows: (string | number)[][]
}

export function ChartCard({
  title,
  description,
  children,
  ariaLabel,
  table,
  height = 260,
  className,
  chartId,
}: {
  title: string
  description: string
  children: React.ReactNode
  ariaLabel: string
  table?: ChartTable
  height?: number | 'auto'
  className?: string
  chartId?: string
}) {
  return (
    <Card className={cn('gap-0 py-0', className)} data-chart={chartId}>
      <CardHeader className="gap-0.5 px-5 pt-4 pb-2">
        <CardTitle className="text-[length:var(--text-h2)] font-semibold text-ink">{title}</CardTitle>
        <CardDescription className="text-[length:var(--text-micro)] text-ink-soft">{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-0 pb-3">
        <div
          role="img"
          aria-label={ariaLabel}
          className="w-full"
          style={height === 'auto' ? undefined : { height }}
        >
          {children}
        </div>
        {table ? (
          <details className="mt-2 px-3">
            <summary className="cursor-pointer text-[length:var(--text-micro)] text-ink-soft">
              ดูข้อมูลเป็นตาราง
            </summary>
            <div className="mt-2 max-h-[220px] overflow-auto">
              <table className="w-full text-[length:var(--text-micro)]">
                <caption className="sr-only">{table.caption}</caption>
                <thead>
                  <tr className="border-b border-border text-left">
                    {table.headers.map((header) => (
                      <th key={header} scope="col" className="py-1 pr-3 font-semibold text-ink">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-border/50">
                      {row.map((cell, cellIndex) => (
                        <td
                          key={cellIndex}
                          className={cn(
                            'py-1 pr-3 text-ink-soft',
                            cellIndex > 0 && 'num text-right',
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        ) : null}
      </CardContent>
    </Card>
  )
}

function barHeight(count: number, perBar = ROW_HEIGHT_PER_BAR): number {
  return Math.min(Math.max(count * perBar + 20, MIN_CHART_HEIGHT), MAX_CHART_HEIGHT)
}

type GroupValueKey = 'sum' | 'mean' | 'count'

function groupValueText(value: number, valueKey: GroupValueKey): string {
  if (valueKey === 'count') return `${formatNumber(value)} ใบ`
  return formatNumber(value, valueKey === 'mean' ? 2 : 0)
}

export const GroupStatChart = memo(function GroupStatChart({
  data,
  valueKey = 'sum',
  title,
  description,
  chartId,
  ariaLabel,
  color = PRIMARY_BAR,
}: {
  data: GroupStat[]
  valueKey?: GroupValueKey
  title: string
  description: string
  chartId: string
  ariaLabel: string
  color?: string
}) {
  const height = barHeight(data.length, 34)
  const topValue = Math.max(...data.map((row) => Number(row[valueKey] ?? 0)))
  const valueName =
    valueKey === 'count'
      ? 'จำนวนใบเสร็จ'
      : valueKey === 'mean'
        ? `ยอดขายเฉลี่ยต่อใบ (${MONEY_UNIT})`
        : `ยอดขายรวม (${MONEY_UNIT})`

  return (
    <ChartCard
      title={title}
      description={description}
      chartId={chartId}
      ariaLabel={ariaLabel}
      table={{
        caption: title,
        headers: ['กลุ่ม', `ยอดขายรวม (${MONEY_UNIT})`, 'ยอดเฉลี่ยต่อใบ', 'จำนวนใบเสร็จ'],
        rows: data.map((row) => [
          row.name,
          formatNumber(row.sum),
          formatNumber(row.mean, 2),
          formatNumber(row.count),
        ]),
      }}
      height={height}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 620, height }}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 72, bottom: 6, left: 8 }}
          barCategoryGap="22%"
        >
          <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
          <XAxis
            type="number"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={172}
            interval={0}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={CURSOR_FILL}
            formatter={(value) => [groupValueText(Number(value ?? 0), valueKey), valueName]}
          />
          <Bar dataKey={valueKey} radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {data.map((row) => (
              <Cell
                key={`${chartId}-${row.key}`}
                fill={Number(row[valueKey] ?? 0) === topValue ? HIGHLIGHT_BAR : color === PRIMARY_BAR ? MUTED_BAR : color}
              />
            ))}
            <LabelList
              dataKey={valueKey}
              position="right"
              formatter={(value: unknown) => groupValueText(Number(value ?? 0), valueKey)}
              fill="var(--ink-soft)"
              fontSize={13}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

export const SalesHistogramChart = memo(function SalesHistogramChart({
  data,
}: {
  data: SalesDistribution
}) {
  return (
    <ChartCard
      title="การกระจายของยอดขายต่อใบเสร็จ"
      description={`จาก ${formatNumber(data.count)} ใบเสร็จ มัธยฐานอยู่ที่ ${formatNumber(data.median, 2)} ${MONEY_UNIT} ช่วงกลางอยู่ระหว่าง ${formatNumber(data.q1, 2)} ถึง ${formatNumber(data.q3, 2)} ${MONEY_UNIT} การกระจายเบ้ขวาจึงควรใช้มัธยฐานเป็นหลัก`}
      chartId="sales-histogram"
      ariaLabel="ฮิสโทแกรมแสดงการกระจายของยอดขายต่อใบเสร็จ"
      table={{
        caption: 'ตารางแจกแจงความถี่ของยอดขายต่อใบเสร็จ',
        headers: [`ช่วงยอดขาย (${MONEY_UNIT})`, 'จำนวนใบเสร็จ', 'สัดส่วน (%)'],
        rows: data.bins.map((bin) => [bin.label, formatNumber(bin.count), `${bin.pct.toFixed(2)}%`]),
      }}
      height={286}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 620, height: 286 }}>
        <BarChart data={data.bins} margin={{ top: 10, right: 20, bottom: 10, left: 14 }} barCategoryGap="8%">
          <CartesianGrid stroke={GRID_STROKE} vertical={false} />
          <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            interval={1}
            angle={-30}
            textAnchor="end"
            height={64}
            tickFormatter={(value) =>
              String(value)
                .split(' ถึง ')
                .map((part) => formatNumber(Number(part)))
                .join('–')
            }
          />
          <YAxis
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={CURSOR_FILL}
            formatter={(value, _name, item) => {
              const pct = Number((item.payload as { pct?: number } | undefined)?.pct ?? 0)
              return [`${formatNumber(Number(value ?? 0))} ใบ (${pct.toFixed(2)}%)`, 'จำนวนใบเสร็จ']
            }}
          />
          <Bar
            dataKey="count"
            name="จำนวนใบเสร็จ"
            fill={PRIMARY_BAR}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

export const HourlySalesChart = memo(function HourlySalesChart({ data }: { data: HourPoint[] }) {
  const top = data.reduce((best, row) => (row.sum > best.sum ? row : best), data[0])
  const total = data.reduce((sum, row) => sum + row.sum, 0)

  return (
    <ChartCard
      title="ยอดขายรวมรายชั่วโมง"
      description={`高峰期อยู่ที่ ${top.label} ทำยอด ${formatNumber(top.sum)} ${MONEY_UNIT} หรือ ${top.share.toFixed(2)}% ของยอดทั้งวัน ใช้จัดกำลังคนและเวลาเติมสต็อก`}
      chartId="hourly-sales"
      ariaLabel="กราฟแท่งแสดงยอดขายรวมของแต่ละชั่วโมงในหนึ่งวัน"
      table={{
        caption: 'ยอดขายรวมรายชั่วโมง',
        headers: ['ชั่วโมง', `ยอดขายรวม (${MONEY_UNIT})`, 'จำนวนใบเสร็จ', 'สัดส่วน (%)'],
        rows: data.map((row) => [
          row.label,
          formatNumber(row.sum),
          formatNumber(row.count),
          `${row.share.toFixed(2)}%`,
        ]),
      }}
      height={286}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 620, height: 286 }}>
        <BarChart data={data} margin={{ top: 10, right: 16, bottom: 10, left: 14 }} barCategoryGap="18%">
          <CartesianGrid stroke={GRID_STROKE} vertical={false} />
          <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            interval={1}
          />
          <YAxis
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={CURSOR_FILL}
            formatter={(value, _name, item) => {
              const row = item.payload as HourPoint
              return [
                `${formatNumber(Number(value ?? 0))} ${MONEY_UNIT} (${row.count} ใบ)`,
                `ชั่วโมง ${row.label}`,
              ]
            }}
          />
          <Bar dataKey="sum" radius={[3, 3, 0, 0]} isAnimationActive={false}>
            {data.map((row) => (
              <Cell key={row.label} fill={row.hour === top.hour ? HIGHLIGHT_BAR : MUTED_BAR} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="sr-only">
        ยอดขายรวมทั้งวัน {formatNumber(total)} {MONEY_UNIT}
      </p>
    </ChartCard>
  )
})

export const VariableBoxChart = memo(function VariableBoxChart({
  item,
  title,
  height = 270,
}: {
  item: VariableBoxplot
  title?: string
  height?: number
}) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const groups = item.groups
  const mins = groups.map((group) => group.whiskerLow)
  const maxs = groups.map((group) => group.whiskerHigh)
  const rawMin = Math.min(...mins)
  const rawMax = Math.max(...maxs)
  const pad = Math.max(0.5, (rawMax - rawMin) * 0.12)
  const domainMin = Math.max(0, rawMin - pad)
  const domainMax = rawMax + pad
  const span = Math.max(1e-6, domainMax - domainMin)

  const PAD = { top: 22, right: 30, bottom: 70, left: 52 }
  const plotBottom = height - PAD.bottom
  const plotHeight = plotBottom - PAD.top
  const yScale = (value: number) => plotBottom - ((value - domainMin) / span) * plotHeight
  const totalOutliers = groups.reduce((sum, group) => sum + group.outlierCount, 0)
  const topMedian = Math.max(...groups.map((group) => group.median))

  return (
    <ChartCard
      title={title ?? `เปรียบเทียบการกระจาย ${item.label} ระหว่างกลุ่มต่าง ๆ`}
      description={`แสดงช่วง Q1 ถึง Q3 เส้นมัธยฐาน และขอบค่าปกติ พบค่าสุดโต่ง ${formatNumber(totalOutliers)} ครั้ง ใช้เทียบค่ากลางระหว่างกลุ่มโดยไม่โดนค่าสุดโต่งดึง`}
      chartId={`boxplot-${item.variable}`}
      ariaLabel={`แผนภาพกล่องเปรียบเทียบการกระจายของ ${item.label} แยกตามกลุ่ม`}
      table={{
        caption: `สถิติการกระจาย ${item.label} แยกตามกลุ่ม`,
        headers: ['กลุ่ม', 'จำนวนใบเสร็จ', 'ต่ำสุด', 'Q1', 'มัธยฐาน', 'Q3', 'สูงสุด', 'เฉลี่ย', 'ค่าสุดโต่ง'],
        rows: groups.map((group) => [
          group.group,
          formatNumber(group.count),
          `${group.min} ${item.unit}`,
          `${group.q1} ${item.unit}`,
          `${group.median} ${item.unit}`,
          `${group.q3} ${item.unit}`,
          `${group.max} ${item.unit}`,
          `${group.mean.toFixed(2)} ${item.unit}`,
          formatNumber(group.outlierCount),
        ]),
      }}
      height={height}
    >
      <div ref={ref} style={{ width: '100%', height }}>
        {width > 0 ? (
          <svg width={width} height={height}>
            {Array.from({ length: 5 }, (_, index) => {
              const value = domainMin + (index / 4) * span
              const y = yScale(value)
              return (
                <g key={index}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke={GRID_STROKE} />
                  <text x={PAD.left - 6} y={y} textAnchor="end" dominantBaseline="middle" {...AXIS_TICK}>
                    {value.toFixed(value % 1 === 0 ? 0 : 1)}
                  </text>
                </g>
              )
            })}
            {groups.map((group, index) => {
              const innerWidth = width - PAD.left - PAD.right
              const center = PAD.left + ((index + 0.5) * innerWidth) / groups.length
              const boxWidth = Math.max(28, Math.min(64, (innerWidth / groups.length) * 0.42))
              const color = group.median === topMedian ? HIGHLIGHT_BAR : MUTED_BAR
              const yQ3 = yScale(group.q3)
              const yQ1 = yScale(group.q1)
              const boxHeight = Math.max(3, yQ1 - yQ3)
              const yMed = yScale(group.median)
              const yLow = yScale(group.whiskerLow)
              const yHigh = yScale(group.whiskerHigh)

              return (
                <g key={group.group}>
                  <title>
                    {`${group.group} ${formatNumber(group.count)} ใบ ต่ำสุด ${group.min} สูงสุด ${group.max} ช่วงกลาง Q1 ถึง Q3 คือ ${group.q1} ถึง ${group.q3} มัธยฐาน ${group.median} เฉลี่ย ${group.mean} ${item.unit}`}
                  </title>
                  <line x1={center} x2={center} y1={yHigh} y2={yLow} stroke={color} strokeWidth={1.6} />
                  <line x1={center - 10} x2={center + 10} y1={yHigh} y2={yHigh} stroke={color} strokeWidth={1.6} />
                  <line x1={center - 10} x2={center + 10} y1={yLow} y2={yLow} stroke={color} strokeWidth={1.6} />
                  <rect
                    x={center - boxWidth / 2}
                    y={yQ3}
                    width={boxWidth}
                    height={boxHeight}
                    fill={color}
                    fillOpacity={0.32}
                    stroke={color}
                    strokeWidth={1.5}
                    rx={2}
                  />
                  <line
                    x1={center - boxWidth / 2}
                    x2={center + boxWidth / 2}
                    y1={yMed}
                    y2={yMed}
                    stroke="var(--ink)"
                    strokeWidth={2.5}
                  />
                  <text
                    x={center}
                    y={yQ3 - 12}
                    textAnchor="middle"
                    fill="var(--ink)"
                    fontSize={13}
                  >
                    {`มัธยฐาน ${group.median}`}
                  </text>
                  <text
                    x={center}
                    y={height - 52}
                    textAnchor="end"
                    transform={`rotate(-20 ${center} ${height - 52})`}
                    {...AXIS_TICK}
                  >
                    {group.group}
                  </text>
                </g>
              )
            })}
          </svg>
        ) : null}
      </div>
    </ChartCard>
  )
})

export const QualityAuditChart = memo(function QualityAuditChart({
  issues,
}: {
  issues: QualityIssue[]
}) {
  const height = barHeight(issues.length, 36)
  const topRows = Math.max(...issues.map((item) => item.rows))
  return (
    <ChartCard
      title="บันทึกคุณภาพข้อมูลก่อนวิเคราะห์"
      description="ตรวจจ้ำ ตรวจจุดที่ตัวเลขผิดเงื่อนไข ตรวจรูปแบบหมวด และตรวจค่าสุดโต่ง โดยไม่ตัดแถวใดออกจากชุด"
      chartId="quality-audit"
      ariaLabel="กราฟแท่งแสดงจำนวนแถวของปัญหาคุณภาพข้อมูลและการจัดการ"
      table={{
        caption: 'รายการตรวจสอบคุณภาพข้อมูล',
        headers: ['ประเด็นที่พบ', 'มิติคุณภาพ', 'จำนวน'],
        rows: issues.map((item) => [item.label, item.dimension, formatNumber(item.rows)]),
      }}
      height={height}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 620, height }}>
        <BarChart
          data={issues}
          layout="vertical"
          margin={{ top: 6, right: 64, bottom: 6, left: 8 }}
          barCategoryGap="24%"
        >
          <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
          <XAxis
            type="number"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatNumber(Number(value))}
          />
          <YAxis
            type="category"
            dataKey="label"
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            width={212}
            interval={0}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={CURSOR_FILL}
            formatter={(value) => [`${formatNumber(Number(value ?? 0))} รายการ`, 'จำนวน']}
          />
          <Bar dataKey="rows" radius={[0, 3, 3, 0]} isAnimationActive={false}>
            {issues.map((item) => (
              <Cell
                key={`quality-${item.label}`}
                fill={item.rows === topRows ? HIGHLIGHT_BAR : MUTED_BAR}
              />
            ))}
            <LabelList
              dataKey="rows"
              position="right"
              formatter={(value: unknown) => formatNumber(Number(value ?? 0))}
              fill="var(--ink-soft)"
              fontSize={13}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
})

function correlationAlpha(value: number | null): number {
  if (value === null) return 0
  return Math.min(Math.abs(value), 1) * 0.85
}

function correlationColor(value: number | null): string {
  if (value === null) return 'transparent'
  const strength = Math.abs(value)
  if (strength < 0.1) return 'var(--card)'
  const base = value >= 0 ? CHART_COLORS[0] : CHART_COLORS[1]
  return `color-mix(in srgb, ${base} ${Math.round(correlationAlpha(value) * 100)}%, var(--card))`
}

export const CorrelationHeatmap = memo(function CorrelationHeatmap({
  fields,
  values,
}: CorrelationMatrix) {
  const offDiagonal = values.flatMap((row, rowIndex) =>
    row.filter((_, columnIndex) => columnIndex !== rowIndex),
  )
  const strongest = offDiagonal.reduce<number>(
    (best, value) => (value === null ? best : Math.max(best, Math.abs(value))),
    0,
  )

  return (
    <ChartCard
      title="ความสัมพันธ์ระหว่างตัวแปรตัวเลข"
      description={`สัมพันธ์สูงสุด ${strongest.toFixed(2)} จาก ${fields.length} ตัวแปรหลัก · คอลัมน์การเงินได้ค่าเท่ากับหนึ่งเพราะคำนวณจากสูตรเดียวกัน จึงอ่านเป็นตัวขับยอดขายไม่ได้`}
      chartId="correlation"
      ariaLabel="ตารางความร้อนแสดงความสัมพันธ์ระหว่างตัวแปรตัวเลข"
      height="auto"
    >
      <div className="overflow-auto px-3 pb-1">
        <table className="w-full text-[length:var(--text-micro)]">
          <caption className="sr-only">เมทริกซ์สหสัมพันธ์</caption>
          <thead>
            <tr>
              <th scope="col" className="py-1 pr-2 text-left font-semibold text-ink" />
              {fields.map((field) => (
                <th key={field} scope="col" className="py-1 px-1 text-right font-semibold text-ink">
                  {field}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {fields.map((field, rowIndex) => (
              <tr key={field}>
                <th scope="row" className="py-1 pr-2 text-left font-medium text-ink">
                  {field}
                </th>
                {values[rowIndex].map((value, columnIndex) => (
                  <td
                    key={`${field}-${fields[columnIndex]}`}
                    className="num px-1 py-1.5 text-center"
                    style={{
                      background: correlationColor(value),
                      color: correlationAlpha(value) > 0.5 ? 'var(--card)' : 'var(--text)',
                    }}
                  >
                    {value === null ? '—' : value.toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
})
