import { memo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '@/lib/config'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from './shared'

export interface SimpleAreaChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
}

export const SimpleAreaChart = memo(function SimpleAreaChart({
  data,
  xKey,
  yKey,
  height = 260,
  color = CHART_COLORS[0],
  formatValue,
}: SimpleAreaChartProps) {
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <AreaChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={tickFormatter} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value) => [formatValue?.(Number(value ?? 0)) ?? String(value ?? 0), yKey]}
        />
        <Area
          dataKey={yKey}
          stroke={color}
          fill={color}
          fillOpacity={0.25}
          strokeWidth={2}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
})
