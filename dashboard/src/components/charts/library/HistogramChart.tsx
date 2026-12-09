import { memo, useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '@/lib/config'
import { histogramBins } from '@/lib/stats'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from './shared'

export interface HistogramChartProps {
  values: number[]
  binCount?: number
  height?: number
  color?: string
  formatValue?: (value: number) => string
}

export const HistogramChart = memo(function HistogramChart({
  values,
  binCount = 20,
  height = 260,
  color = CHART_COLORS[0],
  formatValue,
}: HistogramChartProps) {
  const rows = useMemo(
    () =>
      histogramBins(values, binCount).map((bin) => ({
        ...bin,
        label: (bin.x0 + bin.x1) / 2,
      })),
    [values, binCount],
  )
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)
  const domain: [number, number] = rows.length > 0 ? [rows[0].x0, rows[rows.length - 1].x1] : [0, 1]

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <BarChart data={rows} margin={{ top: 4, right: 16, bottom: 4, left: 8 }} barCategoryGap="5%">
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis
          type="number"
          dataKey="label"
          domain={domain}
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          tickFormatter={tickFormatter}
        />
        <YAxis allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} width={56} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value, _name, item) => {
            const bin = (item.payload ?? {}) as { x0?: number; x1?: number }
            const range = `${formatValue?.(Number(bin.x0 ?? 0)) ?? String(bin.x0 ?? 0)} – ${
              formatValue?.(Number(bin.x1 ?? 0)) ?? String(bin.x1 ?? 0)
            }`
            return [String(Number(value ?? 0)), range]
          }}
        />
        <Bar dataKey="count" fill={color} radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
})
