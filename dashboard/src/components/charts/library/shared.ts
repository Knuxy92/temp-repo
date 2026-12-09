import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { CHART_COLORS } from '@/lib/config'

export const AXIS_TICK = { fill: 'var(--ink-soft)', fontSize: 13 }
export const GRID_STROKE = 'var(--border)'

export const TOOLTIP_STYLE = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  fontSize: 14,
  color: 'var(--ink)',
} as const

export const CURSOR_FILL = { fill: 'var(--brand-accent)', fillOpacity: 0.16 } as const

export const PRIMARY_BAR = 'var(--chart-1)'
export const MUTED_BAR = 'var(--chart-3)'
export const HIGHLIGHT_BAR = 'var(--chart-2)'

export function seriesColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length]
}

export function useMeasure<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(element)
    setWidth(element.clientWidth)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
