import { memo } from 'react'
import type { ReactNode } from 'react'
import { quantile } from '@/lib/stats'
import { AXIS_TICK, GRID_STROKE, seriesColor, useMeasure } from './shared'

export interface BoxPlotChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
  whiskerK?: number
}

interface BoxStats {
  key: string
  min: number
  q1: number
  median: number
  q3: number
  max: number
  whiskerLow: number
  whiskerHigh: number
  outliers: number[]
}

const PAD = { top: 10, right: 12, bottom: 26, left: 48 }
const MAX_LABEL_CHARS = 12

function groupValues(data: Record<string, unknown>[], xKey: string, yKey: string): Map<string, number[]> {
  const groups = new Map<string, number[]>()
  for (const row of data) {
    const value = Number(row[yKey])
    if (!Number.isFinite(value)) continue
    const key = String(row[xKey])
    const bucket = groups.get(key)
    if (bucket) bucket.push(value)
    else groups.set(key, [value])
  }
  return groups
}

function boxStats(key: string, values: number[], whiskerK: number): BoxStats {
  const sorted = [...values].sort((a, b) => a - b)
  const q1 = quantile(sorted, 0.25)
  const median = quantile(sorted, 0.5)
  const q3 = quantile(sorted, 0.75)
  const iqr = q3 - q1
  const fenceLow = q1 - whiskerK * iqr
  const fenceHigh = q3 + whiskerK * iqr
  let whiskerLow = sorted[0]
  for (const value of sorted) {
    if (value >= fenceLow) {
      whiskerLow = value
      break
    }
  }
  let whiskerHigh = sorted[sorted.length - 1]
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const value = sorted[i]
    if (value <= fenceHigh) {
      whiskerHigh = value
      break
    }
  }
  const outliers = sorted.filter((value) => value < fenceLow || value > fenceHigh)
  return { key, min: sorted[0], q1, median, q3, max: sorted[sorted.length - 1], whiskerLow, whiskerHigh, outliers }
}

function paddedDomain(values: number[]): [number, number] | null {
  if (values.length === 0) return null
  let min = values[0]
  let max = values[0]
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) return [min - 1, max + 1]
  const pad = (max - min) * 0.08
  return [min - pad, max + pad]
}

export const BoxPlotChart = memo(function BoxPlotChart({
  data,
  xKey,
  yKey,
  color = seriesColor(0),
  height = 320,
  formatValue,
  whiskerK = 1.5,
}: BoxPlotChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const stats = [...groupValues(data, xKey, yKey).entries()].map(([key, values]) => boxStats(key, values, whiskerK))
  const domain = paddedDomain(stats.flatMap((s) => [s.min, s.max]))

  let body: ReactNode = null
  if (width > 0 && domain && stats.length > 0) {
    const innerWidth = width - PAD.left - PAD.right
    const plotBottom = height - PAD.bottom
    const plotHeight = plotBottom - PAD.top
    const yScale = (value: number) =>
      plotBottom - ((value - domain[0]) / (domain[1] - domain[0])) * plotHeight
    const columnWidth = innerWidth / stats.length
    const boxWidth = Math.max(6, Math.min(48, columnWidth * 0.5))

    body = (
      <svg width={width} height={height}>
        {Array.from({ length: 5 }, (_, i) => {
          const value = domain[0] + (i / 4) * (domain[1] - domain[0])
          const y = yScale(value)
          return (
            <g key={i}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke={GRID_STROKE} />
              <text x={PAD.left - 6} y={y} textAnchor="end" dominantBaseline="middle" {...AXIS_TICK}>
                {fmt(value)}
              </text>
            </g>
          )
        })}
        {stats.map((s, i) => {
          const center = PAD.left + ((i + 0.5) * innerWidth) / stats.length
          return (
            <g key={s.key}>
              <title>
                {`min=${fmt(s.min)} q1=${fmt(s.q1)} median=${fmt(s.median)} q3=${fmt(s.q3)} max=${fmt(s.max)}`}
              </title>
              <line x1={center} x2={center} y1={yScale(s.whiskerHigh)} y2={yScale(s.whiskerLow)} stroke={color} />
              <rect
                x={center - boxWidth / 2}
                y={yScale(s.q3)}
                width={boxWidth}
                height={yScale(s.q1) - yScale(s.q3)}
                fill={color}
                fillOpacity={0.35}
                stroke={color}
              />
              <line
                x1={center - boxWidth / 2}
                x2={center + boxWidth / 2}
                y1={yScale(s.median)}
                y2={yScale(s.median)}
                stroke="var(--ink)"
                strokeWidth={2}
              />
              {s.outliers.map((value, j) => (
                <circle key={j} cx={center} cy={yScale(value)} r={3} fill="none" stroke={color}>
                  <title>{fmt(value)}</title>
                </circle>
              ))}
              <text x={center} y={height - 8} textAnchor="middle" {...AXIS_TICK}>
                {s.key.length > MAX_LABEL_CHARS ? `${s.key.slice(0, MAX_LABEL_CHARS - 1)}…` : s.key}
              </text>
            </g>
          )
        })}
      </svg>
    )
  }

  return (
    <div ref={ref} style={{ width: '100%', height }}>
      {body}
    </div>
  )
})
