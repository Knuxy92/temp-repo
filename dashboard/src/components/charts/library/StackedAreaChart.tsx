import { memo } from 'react'
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, seriesColor, TOOLTIP_STYLE } from './shared'

export interface StackedAreaChartProps {
  data: Record<string, unknown>[]
  xKey: string
  seriesKeys: string[]
  colors?: string[]
  height?: number
  formatValue?: (value: number) => string
}

const LEGEND_TEXT = { color: 'var(--ink-soft)', fontSize: 13 } as const

export const StackedAreaChart = memo(function StackedAreaChart({
  data,
  xKey,
  seriesKeys,
  colors,
  height = 260,
  formatValue,
}: StackedAreaChartProps) {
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
          formatter={(value) => formatValue?.(Number(value ?? 0)) ?? String(value ?? 0)}
        />
        <Legend formatter={(value) => <span style={LEGEND_TEXT}>{value}</span>} />
        {seriesKeys.map((key, index) => {
          const seriesStroke = colors?.[index] ?? seriesColor(index)
          return (
            <Area
              key={key}
              dataKey={key}
              stackId="stack"
              stroke={seriesStroke}
              fill={seriesStroke}
              fillOpacity={0.45}
              strokeWidth={2}
              isAnimationActive={false}
            />
          )
        })}
      </AreaChart>
    </ResponsiveContainer>
  )
})
