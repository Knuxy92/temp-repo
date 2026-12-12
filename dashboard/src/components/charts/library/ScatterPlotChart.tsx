import { memo } from 'react'
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART_COLORS } from '@/lib/config'
import { AXIS_TICK, CURSOR_FILL, GRID_STROKE, TOOLTIP_STYLE } from './shared'

export interface ScatterPlotChartProps {
  data: Record<string, unknown>[]
  xKey: string
  yKey: string
  color?: string
  height?: number
  formatValue?: (value: number) => string
  logX?: boolean
  logY?: boolean
}

export const ScatterPlotChart = memo(function ScatterPlotChart({
  data,
  xKey,
  yKey,
  height = 260,
  color = CHART_COLORS[0],
  formatValue,
  logX = false,
  logY = false,
}: ScatterPlotChartProps) {
  const tickFormatter = (value: unknown) => formatValue?.(Number(value ?? 0)) ?? String(value)

  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 620, height }}>
      <ScatterChart margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
        <CartesianGrid stroke={GRID_STROKE} />
        <XAxis
          type="number"
          dataKey={xKey}
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          domain={['auto', 'auto']}
          scale={logX ? 'log' : 'auto'}
          tickFormatter={tickFormatter}
        />
        <YAxis
          type="number"
          dataKey={yKey}
          tick={AXIS_TICK}
          axisLine={false}
          tickLine={false}
          width={56}
          domain={['auto', 'auto']}
          scale={logY ? 'log' : 'auto'}
          tickFormatter={tickFormatter}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={CURSOR_FILL}
          formatter={(value, name) => [formatValue?.(Number(value ?? 0)) ?? String(value ?? 0), String(name)]}
        />
        <Scatter data={data} fill={color} fillOpacity={0.7} isAnimationActive={false} />
      </ScatterChart>
    </ResponsiveContainer>
  )
})
