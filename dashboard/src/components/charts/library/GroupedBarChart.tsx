import { memo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE, seriesColor } from './shared'

export interface GroupedBarChartProps {
  data: Record<string, unknown>[]
  xKey: string
  seriesKeys: string[]
  colors?: string[]
  height?: number
  formatValue?: (value: number) => string
}

const LEGEND_TEXT = { color: 'var(--ink-soft)', fontSize: 13 } as const

export const GroupedBarChart = memo(function GroupedBarChart({
  data,
  xKey,
  seriesKeys,
  colors,
  height = 260,
  formatValue,
}: GroupedBarChartProps) {
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <BarChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barCategoryGap="20%">
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={tickFormatter} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value, name) => [formatValue?.(Number(value ?? 0)) ?? String(value ?? 0), name]}
        />
        <Legend wrapperStyle={LEGEND_TEXT} iconType="circle" iconSize={8} />
        {seriesKeys.map((key, index) => (
          <Bar
            key={key}
            dataKey={key}
            fill={colors?.[index] ?? seriesColor(index)}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
})
