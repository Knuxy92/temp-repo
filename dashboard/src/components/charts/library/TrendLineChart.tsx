import { memo } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, seriesColor, TOOLTIP_STYLE } from './shared'

export interface TrendLineChartProps {
  data: Record<string, unknown>[]
  xKey: string
  seriesKeys: string[]
  colors?: string[]
  height?: number
  formatValue?: (value: number) => string
}

const LEGEND_TEXT = { color: 'var(--ink-soft)', fontSize: 13 } as const

export const TrendLineChart = memo(function TrendLineChart({
  data,
  xKey,
  seriesKeys,
  colors,
  height = 260,
  formatValue,
}: TrendLineChartProps) {
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <LineChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} tickFormatter={tickFormatter} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value) => formatValue?.(Number(value ?? 0)) ?? String(value ?? 0)}
        />
        <Legend formatter={(value) => <span style={LEGEND_TEXT}>{value}</span>} />
        {seriesKeys.map((key, index) => (
          <Line
            key={key}
            dataKey={key}
            type="monotone"
            dot={false}
            strokeWidth={2}
            stroke={colors?.[index] ?? seriesColor(index)}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
})
