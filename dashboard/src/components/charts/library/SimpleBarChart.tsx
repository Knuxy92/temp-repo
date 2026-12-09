import { memo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '@/lib/config'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from './shared'

export interface SimpleBarChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  height?: number
  color?: string
  layout?: 'horizontal' | 'vertical'
  formatValue?: (value: number) => string
}

export const SimpleBarChart = memo(function SimpleBarChart({
  data,
  xKey,
  yKey,
  height = 260,
  color = CHART_COLORS[0],
  layout = 'horizontal',
  formatValue,
}: SimpleBarChartProps) {
  const isVertical = layout === 'vertical'
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <BarChart
        data={data}
        layout={layout}
        margin={{ top: 4, right: 16, bottom: 4, left: 8 }}
        barCategoryGap="20%"
      >
        <CartesianGrid stroke={GRID_STROKE} vertical={isVertical} horizontal={!isVertical} />
        {isVertical ? (
          <>
            <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} tickFormatter={tickFormatter} />
            <YAxis type="category" dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} width={120} interval={0} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
            <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={tickFormatter} />
          </>
        )}
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value) => [formatValue?.(Number(value ?? 0)) ?? String(value ?? 0), yKey]}
        />
        <Bar dataKey={yKey} fill={color} radius={isVertical ? [0, 3, 3, 0] : [3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
})
