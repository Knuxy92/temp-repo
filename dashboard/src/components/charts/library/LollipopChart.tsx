import { memo } from 'react'
import { Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE, seriesColor } from './shared'

export interface LollipopChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
}

interface LollipopShapeProps {
  x: number
  y: number
  width: number
  height: number
  fill?: string
}

export const LollipopChart = memo(function LollipopChart({
  data,
  xKey,
  yKey,
  color = seriesColor(0),
  height = Math.max(200, data.length * 36 + 40),
  formatValue,
}: LollipopChartProps) {
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  const LollipopShape = (shapeProps: unknown) => {
    const { x, y, width: stemWidth, height: stemHeight, fill } = shapeProps as unknown as LollipopShapeProps
    const cy = y + stemHeight / 2
    const dotX = x + stemWidth
    const tone = fill ?? color
    return (
      <g>
        <line x1={x} y1={cy} x2={dotX} y2={cy} stroke={tone} strokeWidth={2} />
        <circle cx={dotX} cy={cy} r={5} fill={tone} />
      </g>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <ComposedChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barCategoryGap="20%">
        <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
        <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={tickFormatter} />
        <YAxis type="category" dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} width={120} interval={0} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value) => [formatValue?.(Number(value ?? 0)) ?? String(value ?? 0), yKey]}
        />
        <Bar dataKey={yKey} fill={color} shape={LollipopShape} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
})
