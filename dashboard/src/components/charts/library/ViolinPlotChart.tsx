import { memo } from 'react'
import type { ReactNode } from 'react'
import { kde, quantile } from '@/lib/stats'
import type { KdePoint } from '@/lib/stats'
import { AXIS_TICK, GRID_STROKE, seriesColor, useMeasure } from './shared'

export interface ViolinPlotChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
  points?: number
}

interface GroupSummary {
  key: string
  values: number[]
  q1: number
  median: number
  q3: number
}

interface Pt {
  x: number
  y: number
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

function summarize(key: string, values: number[]): GroupSummary {
  const q1 = quantile(values, 0.25)
  return { key, values, q1, median: quantile(values, 0.5), q3: quantile(values, 0.75) }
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

function smoothClosedPath(points: Pt[]): string {
  if (points.length < 3) return ''
  const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const start = mid(points[0], points[1])
  let d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)}`
  for (let i = 1; i <= points.length; i += 1) {
    const cur = points[i % points.length]
    const next = points[(i + 1) % points.length]
    const m = mid(cur, next)
    d += ` Q ${cur.x.toFixed(2)} ${cur.y.toFixed(2)} ${m.x.toFixed(2)} ${m.y.toFixed(2)}`
  }
  return `${d} Z`
}

function violinPath(
  kdePoints: KdePoint[],
  cx: number,
  bandWidth: number,
  yScale: (value: number) => number,
  plotTop: number,
  plotBottom: number,
): string {
  const maxDensity = kdePoints.reduce((max, p) => (p.density > max ? p.density : max), 0)
  if (maxDensity <= 0) return ''
  const edge = kdePoints.map((p) => {
    const halfWidth = (p.density / maxDensity) * bandWidth * 0.45
    const y = Math.min(plotBottom, Math.max(plotTop, yScale(p.x)))
    return { left: cx - halfWidth, right: cx + halfWidth, y }
  })
  const loop: Pt[] = [
    ...edge.map((e) => ({ x: e.left, y: e.y })),
    ...[...edge].reverse().map((e) => ({ x: e.right, y: e.y })),
  ]
  return smoothClosedPath(loop)
}

export const ViolinPlotChart = memo(function ViolinPlotChart({
  data,
  xKey,
  yKey,
  color = seriesColor(0),
  height = 320,
  formatValue,
  points = 48,
}: ViolinPlotChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const groups = [...groupValues(data, xKey, yKey).entries()].map(([key, values]) => summarize(key, values))
  const domain = paddedDomain(groups.flatMap((g) => g.values))

  let body: ReactNode = null
  if (width > 0 && domain && groups.length > 0) {
    const innerWidth = width - PAD.left - PAD.right
    const plotTop = PAD.top
    const plotBottom = height - PAD.bottom
    const plotHeight = plotBottom - plotTop
    const yScale = (value: number) =>
      plotBottom - ((value - domain[0]) / (domain[1] - domain[0])) * plotHeight
    const bandWidth = innerWidth / groups.length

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
        {groups.map((g, i) => {
          const center = PAD.left + ((i + 0.5) * innerWidth) / groups.length
          const curve = violinPath(kde(g.values, points), center, bandWidth, yScale, plotTop, plotBottom)
          const boxWidth = Math.max(2, Math.min(8, bandWidth * 0.06))
          return (
            <g key={g.key}>
              <title>{`n=${g.values.length} median=${fmt(g.median)}`}</title>
              {curve && <path d={curve} fill={color} fillOpacity={0.3} stroke={color} />}
              <rect
                x={center - boxWidth / 2}
                y={yScale(g.q3)}
                width={boxWidth}
                height={yScale(g.q1) - yScale(g.q3)}
                fill="var(--ink)"
                fillOpacity={0.25}
              />
              <line
                x1={center - boxWidth}
                x2={center + boxWidth}
                y1={yScale(g.median)}
                y2={yScale(g.median)}
                stroke="var(--ink)"
                strokeWidth={2}
              />
              <text x={center} y={height - 8} textAnchor="middle" {...AXIS_TICK}>
                {g.key.length > MAX_LABEL_CHARS ? `${g.key.slice(0, MAX_LABEL_CHARS - 1)}…` : g.key}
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
