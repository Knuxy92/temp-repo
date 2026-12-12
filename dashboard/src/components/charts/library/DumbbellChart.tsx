import { memo } from 'react'
import { Bar, CartesianGrid, ComposedChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, GRID_STROKE, seriesColor } from './shared'

export interface DumbbellChartProps {
  data: Record<string, unknown>[]
  xKey: string
  startKey: string
  endKey: string
  colorStart?: string
  colorEnd?: string
  height?: number
  formatValue?: (value: number) => string
}

interface DumbbellShapeProps {
  x: number
  y: number
  width: number
  height: number
  payload: { start: number; end: number; [key: string]: unknown }
}

export const DumbbellChart = memo(function DumbbellChart({
  data,
  xKey,
  startKey,
  endKey,
  colorStart = seriesColor(0),
  colorEnd = seriesColor(2),
  height = Math.max(200, data.length * 36 + 40),
  formatValue,
}: DumbbellChartProps) {
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)
  const rows = data.map((item) => {
    const start = Number(item[startKey] ?? 0)
    const end = Number(item[endKey] ?? 0)
    return { ...item, low: Math.min(start, end), span: Math.abs(end - start), start, end }
  })

  const DumbbellShape = (shapeProps: unknown) => {
    const { x, y, width: spanWidth, height: spanHeight, payload } = shapeProps as unknown as DumbbellShapeProps
    const cy = y + spanHeight / 2
    const endX = x + spanWidth
    const startLeft = payload.start <= payload.end
    const label = String(payload[xKey] ?? '')
    return (
      <g>
        <title>{`${label}: ${fmt(payload.start)} → ${fmt(payload.end)}`}</title>
        <line x1={x} y1={cy} x2={endX} y2={cy} stroke={GRID_STROKE} strokeWidth={2} />
        <circle cx={x} cy={cy} r={5} fill={startLeft ? colorStart : colorEnd} />
        <circle cx={endX} cy={cy} r={5} fill={startLeft ? colorEnd : colorStart} />
      </g>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <ComposedChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barCategoryGap="20%">
        <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
        <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={tickFormatter} />
        <YAxis type="category" dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} width={120} interval={0} />
        <Bar dataKey="low" stackId="d" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="span" stackId="d" shape={DumbbellShape} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
})
