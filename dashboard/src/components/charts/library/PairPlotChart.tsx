import { memo } from 'react'
import type { ReactNode } from 'react'
import { histogramBins } from '@/lib/stats'
import { seriesColor, useMeasure } from './shared'

export interface PairPlotChartProps {
  data: Record<string, unknown>[]
  keys: string[]
  colors?: string[]
  height?: number
  formatValue?: (value: number) => string
}

const LEFT_LABEL = 28
const HEADER_H = 20
const CELL_PAD = 6

function paddedDomain(values: number[]): [number, number] | null {
  if (values.length === 0) return null
  let min = values[0]
  let max = values[0]
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) return [min - 1, max + 1]
  const pad = (max - min) * 0.08
  return [min - pad, max + pad]
}

export const PairPlotChart = memo(function PairPlotChart({
  data,
  keys,
  colors,
  height = 200,
  formatValue,
}: PairPlotChartProps) {
  const [ref, width] = useMeasure<HTMLDivElement>()
  const n = keys.length
  const fmt = (value: number) => formatValue?.(value) ?? String(value)
  const colorAt = (index: number) => colors?.[index] ?? seriesColor(index)
  const valuesByKey = keys.map((key) => data.map((row) => Number(row[key])).filter(Number.isFinite))
  const domains = valuesByKey.map(paddedDomain)
  const cellHeight = height

  let body: ReactNode = null
  if (width > 0 && n >= 2) {
    const cellWidth = (width - LEFT_LABEL) / n
    const xScales = domains.map((d) => {
      if (!d) return null
      const [d0, d1] = d
      return (value: number) => CELL_PAD + ((value - d0) / (d1 - d0)) * (cellWidth - 2 * CELL_PAD)
    })
    const yScales = domains.map((d) => {
      if (!d) return null
      const [d0, d1] = d
      return (value: number) => cellHeight - CELL_PAD - ((value - d0) / (d1 - d0)) * (cellHeight - 2 * CELL_PAD)
    })

    const renderCell = (i: number, j: number): ReactNode => {
      const xs = xScales[j]
      const ys = yScales[i]
      if (!xs || !ys) return null
      if (i === j) {
        const bins = histogramBins(valuesByKey[j], 12)
        const maxCount = bins.reduce((max, bin) => (bin.count > max ? bin.count : max), 0)
        return bins.map((bin, b) => {
          const x0 = xs(bin.x0)
          const x1 = xs(bin.x1)
          const h = (bin.count / maxCount) * (cellHeight - 2 * CELL_PAD)
          return (
            <rect
              key={b}
              x={x0}
              y={cellHeight - CELL_PAD - h}
              width={Math.max(1, x1 - x0 - 1)}
              height={h}
              fill={colorAt(i)}
              fillOpacity={0.5}
            >
              <title>{`${fmt(bin.x0)} - ${fmt(bin.x1)}: ${bin.count}`}</title>
            </rect>
          )
        })
      }
      const rowKey = keys[i]
      const colKey = keys[j]
      return data.flatMap((row, r) => {
        const xv = Number(row[colKey])
        const yv = Number(row[rowKey])
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) return []
        return [
          <circle key={r} cx={xs(xv)} cy={ys(yv)} r={2} fill={colorAt(j)} fillOpacity={0.6}>
            <title>{`${colKey}=${fmt(xv)} ${rowKey}=${fmt(yv)}`}</title>
          </circle>,
        ]
      })
    }

    body = (
      <div>
        <div
          style={{
            marginLeft: LEFT_LABEL,
            display: 'grid',
            gridTemplateColumns: `repeat(${n}, ${cellWidth}px)`,
            height: HEADER_H,
          }}
        >
          {keys.map((key, j) => (
            <div
              key={`h-${j}`}
              style={{
                fontSize: 13,
                color: 'var(--ink-soft)',
                textAlign: 'center',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {key}
            </div>
          ))}
        </div>
        {keys.map((rowKey, i) => (
          <div key={`r-${i}`} style={{ display: 'flex' }}>
            <div
              style={{
                width: LEFT_LABEL,
                height: cellHeight,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                style={{ transform: 'rotate(-90deg)', fontSize: 13, color: 'var(--ink-soft)', whiteSpace: 'nowrap' }}
              >
                {rowKey}
              </span>
            </div>
            {keys.map((_colKey, j) => (
              <div
                key={`c-${i}-${j}`}
                style={{ width: cellWidth, height: cellHeight, border: '1px solid var(--border)', boxSizing: 'border-box' }}
              >
                <svg width="100%" height={cellHeight}>
                  {renderCell(i, j)}
                </svg>
              </div>
            ))}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div ref={ref} style={{ width: '100%', height: n >= 2 ? HEADER_H + n * cellHeight : 0 }}>
      {body}
    </div>
  )
})
