import { Fragment, memo } from 'react'
import type { CSSProperties } from 'react'

export interface CorrelationHeatmapChartProps {
  fields: string[]
  values: number[][]
  height?: number
  positiveColor?: string
  negativeColor?: string
  formatValue?: (value: number) => string
}

const DEFAULT_POSITIVE = 'var(--accent)'
const DEFAULT_NEGATIVE = '#F08A00'

function hexToRgba(hex: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) return hex
  const rgb = Number.parseInt(match[1], 16)
  return `rgba(${(rgb >> 16) & 255}, ${(rgb >> 8) & 255}, ${rgb & 255}, ${alpha})`
}

const headCellStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '4px 8px',
  color: 'var(--ink-soft)',
  fontSize: 13,
}

export const CorrelationHeatmapChart = memo(function CorrelationHeatmapChart({
  fields,
  values,
  height,
  positiveColor = DEFAULT_POSITIVE,
  negativeColor = DEFAULT_NEGATIVE,
  formatValue = (value) => value.toFixed(2),
}: CorrelationHeatmapChartProps) {
  const cellStyle = (value: number): CSSProperties => {
    if (Number.isNaN(value)) {
      return { ...headCellStyle, background: 'var(--muted)' }
    }
    const alpha = Math.min(1, Math.max(0.05, Math.abs(value)))
    const background = value >= 0 ? hexToRgba(positiveColor, alpha) : hexToRgba(negativeColor, alpha)
    return { ...headCellStyle, background, color: 'white' }
  }

  return (
    <div style={{ height: height ?? '100%', overflow: 'auto' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `minmax(88px, auto) repeat(${fields.length}, minmax(0, 1fr))`,
          gridAutoRows: 'minmax(44px, auto)',
          width: '100%',
        }}
      >
        <div style={headCellStyle} />
        {fields.map((field, index) => (
          <div key={`head-${index}-${field}`} style={headCellStyle}>
            {field}
          </div>
        ))}
        {fields.map((rowField, rowIndex) => (
          <Fragment key={`row-${rowIndex}-${rowField}`}>
            <div style={headCellStyle}>{rowField}</div>
            {fields.map((colField, colIndex) => {
              const value = values[rowIndex]?.[colIndex] ?? Number.NaN
              return (
                <div key={`cell-${rowIndex}-${colIndex}-${colField}`} style={cellStyle(value)}>
                  {Number.isNaN(value) ? '—' : formatValue(value)}
                </div>
              )
            })}
          </Fragment>
        ))}
      </div>
    </div>
  )
})
