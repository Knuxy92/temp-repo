import { memo } from 'react'
import type { ReactNode } from 'react'
import { beeswarmLayout } from '@/lib/stats'
import { AXIS_TICK, GRID_STROKE, seriesColor, useMeasure } from './shared'

export interface SwarmPlotChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
  radius?: number
}

const PAD = { top: 10, right: 12, bottom: 26, left: 48 }
const MAX_LABEL_CHARS = 12
const MAX_POINTS_PER_GROUP = 400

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

export const SwarmPlotChart = memo(function SwarmPlotChart({
  data,
  xKey,
  yKey,
  color = seriesColor(0),
  height = 320,
  formatValue,
  radius = 5,
}: SwarmPlotChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const groups = [...groupValues(data, xKey, yKey).entries()]
  const domain = paddedDomain(groups.flatMap(([, values]) => values))

  let body: ReactNode = null
  if (width > 0 && domain && groups.length > 0) {
    const innerWidth = width - PAD.left - PAD.right
    const plotBottom = height - PAD.bottom
    const plotHeight = plotBottom - PAD.top
    const yScale = (value: number) =>
      plotBottom - ((value - domain[0]) / (domain[1] - domain[0])) * plotHeight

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
        {groups.map(([key, values], i) => {
          const center = PAD.left + ((i + 0.5) * innerWidth) / groups.length
          const shown = values.slice(0, MAX_POINTS_PER_GROUP)
          const points = beeswarmLayout(
            shown.map((value) => yScale(value)),
            radius,
          )
          return (
            <g key={key}>
              {shown.length < values.length && <title>{`n=${shown.length}/${values.length}`}</title>}
              {points.map((point, j) => (
                <circle key={j} cx={center + point.offset} cy={point.value} r={radius} fill={color} fillOpacity={0.65}>
                  <title>{fmt(shown[j])}</title>
                </circle>
              ))}
              <text x={center} y={height - 8} textAnchor="middle" {...AXIS_TICK}>
                {key.length > MAX_LABEL_CHARS ? `${key.slice(0, MAX_LABEL_CHARS - 1)}…` : key}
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
