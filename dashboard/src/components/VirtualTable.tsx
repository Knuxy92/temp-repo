import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { ROW_HEIGHT, TABLE_OVERSCAN } from '@/lib/config'
import { cn } from '@/lib/utils'

export type SortValue = string | number | boolean | null | undefined

export interface TableColumn<T> {
  key: string
  label: string
  width: string
  align?: 'left' | 'right'
  sortValue?: (row: T) => SortValue
  render: (row: T, index: number) => ReactNode
}

type SortDirection = 'asc' | 'desc'

interface SortState {
  key: string
  direction: SortDirection
}

interface VirtualTableProps<T> {
  columns: TableColumn<T>[]
  rows: T[]
  ariaLabel: string
  rowKey: (row: T, index: number) => string
  emptyMessage?: string
  heightClass?: string
  className?: string
}

function isMissingSortValue(value: SortValue): boolean {
  return value === null || value === undefined || value === '' || value === 'ยังไม่ระบุ'
}

function compareSortValues(a: SortValue, b: SortValue, direction: SortDirection): number {
  const aMissing = isMissingSortValue(a)
  const bMissing = isMissingSortValue(b)
  if (aMissing && bMissing) return 0
  // ค่าว่างอยู่ท้ายสุดเสมอทั้งเรียงจากน้อยไปมากและมากไปน้อย
  if (aMissing) return 1
  if (bMissing) return -1

  let cmp = 0
  if (typeof a === 'number' && typeof b === 'number') {
    cmp = a - b
  } else if (typeof a === 'boolean' && typeof b === 'boolean') {
    cmp = Number(a) - Number(b)
  } else {
    cmp = String(a).localeCompare(String(b), 'th')
  }
  return direction === 'asc' ? cmp : -cmp
}

function nextSortState(current: SortState | null, key: string): SortState | null {
  if (current === null || current.key !== key) return { key, direction: 'asc' }
  if (current.direction === 'asc') return { key, direction: 'desc' }
  return null
}

function SortIcon({ activeDirection }: { activeDirection: SortDirection | null }) {
  if (activeDirection === 'asc') {
    return <ArrowUp className="size-3.5 shrink-0 text-ink" aria-hidden="true" />
  }
  if (activeDirection === 'desc') {
    return <ArrowDown className="size-3.5 shrink-0 text-ink" aria-hidden="true" />
  }
  return (
    <ArrowUpDown
      className="size-3 shrink-0 text-ink-soft opacity-0 transition-opacity group-hover/sort:opacity-70 group-focus-visible/sort:opacity-70"
      aria-hidden="true"
    />
  )
}

export function VirtualTable<T>({
  columns,
  rows,
  ariaLabel,
  rowKey,
  emptyMessage = 'ไม่มีข้อมูล',
  heightClass = 'h-[520px]',
  className,
}: VirtualTableProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [sortState, setSortState] = useState<SortState | null>(null)

  const activeColumn = useMemo(
    () => (sortState ? columns.find((col) => col.key === sortState.key) : undefined),
    [columns, sortState],
  )

  const displayRows = useMemo(() => {
    const sortGetter = activeColumn?.sortValue
    if (!sortState || !sortGetter) return rows
    const { direction } = sortState
    return [...rows].sort((a, b) => compareSortValues(sortGetter(a), sortGetter(b), direction))
  }, [rows, activeColumn, sortState])

  const virtualizer = useVirtualizer({
    count: displayRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: TABLE_OVERSCAN,
  })

  const template = columns.map((column) => column.width).join(' ')
  const minWidth = `calc(${columns.map((column) => column.width).join(' + ')})`

  return (
    <div
      ref={scrollRef}
      role="table"
      aria-label={ariaLabel}
      aria-rowcount={displayRows.length}
      className={cn('overflow-auto [scrollbar-gutter:stable]', heightClass, className)}
    >
      <div style={{ minWidth }} className="relative">
        <div
          role="row"
          className="row-grid sticky top-0 z-10 border-b border-border bg-card shadow-[0_1px_0_var(--border)]"
          style={{ gridTemplateColumns: template }}
        >
          {columns.map((column) => {
            const sortable = column.sortValue !== undefined
            const activeDirection =
              sortable && sortState?.key === column.key ? sortState.direction : null
            const ariaSort = !sortable
              ? undefined
              : activeDirection === 'asc'
                ? 'ascending'
                : activeDirection === 'desc'
                  ? 'descending'
                  : 'none'

            return (
              <div
                key={column.key}
                role="columnheader"
                aria-sort={ariaSort}
                className={cn(
                  'px-3 py-2.5 text-[length:var(--text-micro)] font-semibold whitespace-nowrap text-ink-soft',
                  column.align === 'right' ? 'text-right' : 'text-left',
                )}
              >
                {sortable ? (
                  <button
                    type="button"
                    onClick={() => setSortState((current) => nextSortState(current, column.key))}
                    className={cn(
                      'group/sort inline-flex max-w-full items-center gap-1 rounded-[4px] transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none',
                      activeDirection && 'text-ink',
                      column.align === 'right' && 'ml-auto flex-row-reverse',
                    )}
                    title={`จัดเรียงตาม ${column.label}`}
                  >
                    <span>{column.label}</span>
                    <SortIcon activeDirection={activeDirection} />
                  </button>
                ) : (
                  column.label
                )}
              </div>
            )
          })}
        </div>

        {displayRows.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-ink-soft">{emptyMessage}</p>
        ) : (
          <div role="rowgroup" style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = displayRows[virtualRow.index]
              return (
                <div
                  key={rowKey(row, virtualRow.index)}
                  role="row"
                  aria-rowindex={virtualRow.index + 2}
                  className="row-grid absolute inset-x-0 items-center border-b border-border/60 text-[length:var(--text-sm)] transition-colors hover:bg-soft"
                  style={{
                    gridTemplateColumns: template,
                    height: virtualRow.size,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  {columns.map((column) => (
                    <div
                      key={column.key}
                      role="cell"
                      className={cn(
                        'truncate px-3 text-ink',
                        column.align === 'right' ? 'num text-right' : 'text-left',
                      )}
                    >
                      {column.render(row, virtualRow.index)}
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
