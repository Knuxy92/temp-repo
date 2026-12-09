import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useElementWidth } from '@/hooks/useElementWidth'
import { MONEY_UNIT } from '@/lib/config'
import { formatCompact, formatNumber } from '@/lib/format'
import type { Summary } from '@/lib/filters'
import { cn } from '@/lib/utils'

const COMPACT_BELOW = 420

interface SummaryPanelProps {
  summary: Summary
  collapsed: boolean
  onToggle: () => void
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 py-2 last:border-0">
      <dt className="text-[length:var(--text-sm)] text-ink-soft">{label}</dt>
      <dd className="num min-w-0 text-right text-[length:var(--text-sm)] font-semibold break-words text-ink">{value}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="eyebrow mb-1">{title}</h3>
      <dl>{children}</dl>
    </section>
  )
}

function MiniStat({
  label,
  value,
  primary = false,
}: {
  label: string
  value: string
  primary?: boolean
}) {
  return (
    <div className="min-w-0 xl:w-full">
      <dt className="text-[length:var(--text-micro)] text-ink-soft">{label}</dt>
      <dd
        className={cn(
          'num mt-0.5 leading-tight font-semibold',
          primary ? 'text-xl text-brand' : 'text-base text-ink',
        )}
      >
        {value}
      </dd>
    </div>
  )
}

function ToggleButton({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const Icon = collapsed ? PanelRightOpen : PanelRightClose
  const label = collapsed ? 'ขยายสรุปข้อมูลที่เลือก' : 'ย่อสรุปข้อมูลที่เลือก'
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-label={label}
      title={label}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  )
}

export function SummaryPanel({ summary, collapsed, onToggle }: SummaryPanelProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const compact = width > 0 && width < COMPACT_BELOW
  const median = summary.medianSales === null ? '—' : formatNumber(summary.medianSales, 2)
  const totalValue = compact ? formatCompact(summary.totalSales) : formatNumber(summary.totalSales, 2)
  const avgValue = compact ? formatCompact(summary.avgSales) : formatNumber(summary.avgSales, 2)

  if (collapsed) {
    return (
      <Card className="gap-0 py-0 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
        <div
          ref={ref}
          className="flex items-center gap-4 p-3 xl:flex-col xl:items-stretch xl:gap-4 xl:text-center"
        >
          <div className="flex items-center justify-between xl:justify-center">
            <ToggleButton collapsed onToggle={onToggle} />
          </div>
          <dl className="flex flex-1 flex-wrap items-center justify-around gap-x-6 gap-y-2 xl:flex-col xl:items-stretch xl:gap-4">
            <MiniStat label="ยอดขายรวม" value={totalValue} primary />
            <MiniStat label="ยอดเฉลี่ยต่อใบ" value={avgValue} />
            <MiniStat label="ใบเสร็จ" value={compact ? formatCompact(summary.count) : formatNumber(summary.count)} />
          </dl>
        </div>
      </Card>
    )
  }

  return (
    <Card className="gap-0 py-0 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
      <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-3">
        <div>
          <h2 className="text-[length:var(--text-h2)] font-semibold text-ink">สรุปกลุ่มที่เลือก</h2>
          <p className="text-[length:var(--text-micro)] text-ink-soft">
            คำนวณจากข้อมูลที่ผ่านตัวกรองปัจจุบัน
          </p>
        </div>
        <ToggleButton collapsed={false} onToggle={onToggle} />
      </div>

      <div ref={ref} className="flex flex-col gap-5 px-5 pt-1 pb-5">
        <div className="rounded-xl bg-soft px-4 py-3.5">
          <p className="text-[length:var(--text-sm)] font-medium text-brand">ยอดขายรวมทั้งกลุ่ม</p>
          <p className="num mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-none">
            <span className="min-w-0 text-[length:var(--text-display)] font-semibold break-words text-ink">
              {totalValue}
            </span>
            <span className="text-[length:var(--text-sm)] whitespace-nowrap text-ink-soft">{MONEY_UNIT}</span>
          </p>
          <p className="mt-2 text-[length:var(--text-micro)] text-ink-soft">
            รวมทุกใบเสร็จที่ผ่านตัวกรองปัจจุบัน
          </p>
        </div>

        <Section title="ยอดขายและจำนวน">
          <Row label="จำนวนใบเสร็จ" value={`${formatNumber(summary.count)} ใบ`} />
          <Row label="ยอดขายรวม" value={`${formatNumber(summary.totalSales, 2)}`} />
          <Row label="ยอดขายเฉลี่ย" value={`${formatNumber(summary.avgSales, 2)}`} />
          <Row label="ยอดขายมัธยฐาน" value={`${median}`} />
          <Row label="จำนวนชิ้นรวม" value={`${formatNumber(summary.totalQuantity)} ชิ้น`} />
        </Section>

        <Section title="ลูกค้าและคุณภาพ">
          <Row label="คะแนนความพึงพอใจเฉลี่ย" value={formatNumber(summary.avgRating, 2)} />
          <Row label="ใบเสร็จของสมาชิก" value={`${formatNumber(summary.memberCount)} ใบ`} />
          <Row label="แถวที่ติดธงคุณภาพ" value={`${formatNumber(summary.flaggedCount)} แถว`} />
        </Section>
      </div>
    </Card>
  )
}
