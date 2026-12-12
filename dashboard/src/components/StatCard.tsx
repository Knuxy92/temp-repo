import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string
  unit?: string
  className?: string
}

export function StatCard({ label, value, unit, className }: StatCardProps) {
  return (
    <div className={cn('card-surface px-5 py-4', className)}>
      <p className="text-[length:var(--text-h2)] leading-snug font-semibold text-ink">{label}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
        <span className="min-w-0 text-[length:var(--text-display)] leading-none font-semibold text-ink [font-variant-numeric:tabular-nums] break-words">
          {value}
        </span>
        {unit ? <span className="text-sm whitespace-nowrap text-ink-soft">{unit}</span> : null}
      </p>
    </div>
  )
}