import { memo, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '@/lib/config'
import { kde } from '@/lib/stats'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from './shared'

export interface KdePlotChartProps {
  values: number[]
  points?: number
  height?: number
  color?: string
  formatValue?: (value: number) => string
}

export const KdePlotChart = memo(function KdePlotChart({
  values,
  points = 64,
  height = 260,
  color = CHART_COLORS[0],
  formatValue,
}: KdePlotChartProps) {
  const rows = useMemo(() => kde(values, points), [values, points])
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)
  const domain: [number | string, number | string] = rows.length > 0 ? ['dataMin', 'dataMax'] : [0, 1]

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <AreaChart data={rows} margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis
          type="number"
          dataKey="x"
          domain={domain}
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          tickFormatter={tickFormatter}
        />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          labelFormatter={(label) => formatValue?.(Number(label ?? 0)) ?? String(label)}
          formatter={(value, name) => [String(Number(value ?? 0)), name]}
        />
        <Area
          type="monotone"
          dataKey="density"
          stroke={color}
          fill={color}
          fillOpacity={0.25}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
})
