import type { CSSProperties } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function SkeletonBlock({
  className,
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return <div className={cn('skeleton-block', className)} style={style} aria-hidden="true" />
}

export function TableSkeleton({ rows = 12 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2 p-4" role="status" aria-label="กำลังโหลดข้อมูล">
      {Array.from({ length: rows }, (_, index) => (
        <SkeletonBlock key={index} className="h-7 w-full" />
      ))}
      <span className="sr-only">กำลังโหลดข้อมูล</span>
    </div>
  )
}

export function SummarySkeleton() {
  return (
    <div className="flex flex-col gap-4 p-5" role="status" aria-label="กำลังสรุปข้อมูล">
      <SkeletonBlock className="h-4 w-24" />
      <SkeletonBlock className="h-9 w-32" />
      <div className="grid grid-cols-2 gap-3">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-16" />
      </div>
      <SkeletonBlock className="h-4 w-20" />
      <SkeletonBlock className="h-2.5 w-full" />
      <SkeletonBlock className="h-2.5 w-full" />
      <SkeletonBlock className="h-2.5 w-4/5" />
      <span className="sr-only">กำลังสรุปข้อมูล</span>
    </div>
  )
}

export function StatCardSkeleton() {
  return (
    <div className="card-surface flex h-[128px] flex-col justify-between px-5 py-4">
      <SkeletonBlock className="h-3 w-24" />
      <SkeletonBlock className="h-8 w-32" />
      <SkeletonBlock className="h-3 w-28" />
    </div>
  )
}

export function ChartSkeleton() {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-0.5 px-5 pt-4 pb-2">
        <SkeletonBlock className="h-7 w-40" />
        <SkeletonBlock className="h-5 w-52" />
      </CardHeader>
      <CardContent className="px-2 pt-0 pb-3">
        <div className="h-[260px] w-full">
          <SkeletonBlock className="h-full w-full" />
        </div>
        <div className="mt-2 px-3">
          <SkeletonBlock className="h-4 w-24" />
        </div>
      </CardContent>
    </Card>
  )
}

// skeleton ตอนรอ debounce ของตัวกรอง ไล่กรอบตามคอลัมน์จริงของตารางผลลัพธ์
const EXPLORER_COLUMN_WIDTHS = [76, 120, 72, 92, 96, 84, 88, 130, 88, 160]

function TablePendingSkeleton() {
  return (
    <div className="h-[560px] overflow-hidden px-4 py-3" role="status" aria-label="กำลังปรับผลลัพธ์">
      <div className="flex gap-3 border-b border-border pb-2.5">
        {EXPLORER_COLUMN_WIDTHS.map((width, index) => (
          <SkeletonBlock key={index} className="h-3 min-w-0" style={{ flexBasis: width }} />
        ))}
      </div>
      {Array.from({ length: 14 }, (_, row) => (
        <div key={row} className="flex items-center gap-3 border-b border-border/50 py-[7px]">
          {EXPLORER_COLUMN_WIDTHS.map((width, column) => (
            <SkeletonBlock key={column} className="h-4 min-w-0" style={{ flexBasis: width }} />
          ))}
        </div>
      ))}
      <span className="sr-only">กำลังปรับผลลัพธ์</span>
    </div>
  )
}

function ChartsPendingSkeleton() {
  return (
    <div className="h-[560px] overflow-hidden px-4 py-4" role="status" aria-label="กำลังปรับผลลัพธ์">
      <div className="flex flex-col gap-4">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
      <span className="sr-only">กำลังปรับผลลัพธ์</span>
    </div>
  )
}

export function FilterPendingSkeleton({ view }: { view: 'table' | 'charts' }) {
  return view === 'charts' ? <ChartsPendingSkeleton /> : <TablePendingSkeleton />
}
