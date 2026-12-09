import { memo } from 'react'
import { AXIS_TICK, useMeasure } from './shared'

export interface SlopeChartProps {
  data: Record<string, unknown>[]
  xKey: string
  startKey: string
  endKey: string
  colorUp?: string
  colorDown?: string
  height?: number
  formatValue?: (value: number) => string
}

export const SlopeChart = memo(function SlopeChart({
  data,
  xKey,
  startKey,
  endKey,
  colorUp = 'var(--accent)',
  colorDown = 'var(--accent2)',
  height = 320,
  formatValue,
}: SlopeChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const rows = data.map((item) => {
    const start = Number(item[startKey] ?? 0)
    const end = Number(item[endKey] ?? 0)
    return { label: String(item[xKey] ?? ''), start, end }
  })
  const allValues = rows.flatMap((row) => [row.start, row.end])
  const minAll = allValues.length > 0 ? Math.min(...allValues) : 0
  const maxAll = allValues.length > 0 ? Math.max(...allValues) : 0
  const pad = (maxAll - minAll) * 0.08 || 1
  const lo = minAll - pad
  const hi = maxAll + pad
  const leftX = width * 0.18
  const rightX = width * 0.82
  const topPad = 24
  const bottomPad = 24
  const yFor = (value: number) => topPad + (1 - (value - lo) / (hi - lo)) * (height - topPad - bottomPad)
  const truncate = (label: string) => (label.length > 16 ? `${label.slice(0, 15)}…` : label)

  return (
    <div ref={ref} style={{ width: '100%', height }}>
      {width > 0 && (
        <svg width={width} height={height}>
          {rows.map((row, index) => {
            const tone = row.end >= row.start ? colorUp : colorDown
            const y1 = yFor(row.start)
            const y2 = yFor(row.end)
            return (
              <g key={index}>
                <title>{`${truncate(row.label)}: ${fmt(row.start)} → ${fmt(row.end)}`}</title>
                <line x1={leftX} y1={y1} x2={rightX} y2={y2} stroke={tone} strokeWidth={2} />
                <circle cx={leftX} cy={y1} r={4} fill={tone} />
                <circle cx={rightX} cy={y2} r={4} fill={tone} />
                <text x={leftX - 10} y={y1 + 4} textAnchor="end" fontSize={AXIS_TICK.fontSize} fill={AXIS_TICK.fill}>
                  {truncate(row.label)}
                </text>
                <text x={leftX} y={y1 - 10} textAnchor="middle" fontSize={AXIS_TICK.fontSize} fill="var(--ink)">
                  {fmt(row.start)}
                </text>
                <text x={rightX} y={y2 - 10} textAnchor="middle" fontSize={AXIS_TICK.fontSize} fill="var(--ink)">
                  {fmt(row.end)}
                </text>
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
})
