import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { RangeSlider } from '@/components/ui/slider'
import {
  BRANCH_LABELS,
  CITY_LABELS,
  CUSTOMER_TYPE_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from '@/lib/config'
import type { FilterOptions, Filters } from '@/lib/filters'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface FilterBarProps {
  filters: Filters
  options: FilterOptions
  onChange: (updater: (previous: Filters) => Filters) => void
  onReset: () => void
}

type ArrayFilterKey = {
  [K in keyof Filters]: Filters[K] extends unknown[] ? K : never
}[keyof Filters]

function toggleValue<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((entry) => entry !== value)
    : [...values, value]
}

function ChipGroup<T extends string>({
  label,
  values,
  selected,
  onToggle,
  onClear,
  renderLabel,
  className,
}: {
  label: string
  values: T[]
  selected: T[]
  onToggle: (value: T) => void
  onClear: () => void
  renderLabel?: (value: T) => string
  className?: string
}) {
  const labelId = useId()
  const selectedSet = new Set(selected)

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p id={labelId} className="text-[length:var(--text-sm)] font-medium text-ink">
          {label}
          <span className="num ml-1.5 text-[length:var(--text-micro)] font-normal text-ink-soft">
            {selected.length > 0
              ? `เลือก ${selected.length} จาก ${values.length}`
              : `ทั้งหมด ${formatNumber(values.length)}`}
          </span>
        </p>
        {selected.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="text-[length:var(--text-micro)] font-medium text-brand transition-colors hover:underline"
          >
            ล้าง
          </button>
        ) : null}
      </div>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
        {values.map((value) => {
          const isSelected = selectedSet.has(value)
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(value)}
              className={cn(
                'rounded-full border px-3 py-1 text-[length:var(--text-micro)] transition-colors',
                'focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none',
                isSelected
                  ? 'border-brand bg-soft font-medium text-brand'
                  : 'border-border bg-card text-ink hover:border-brand-mid hover:bg-paper',
              )}
            >
              {renderLabel ? renderLabel(value) : value}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const LABEL_MAPS: Record<string, Record<string, string>> = {
  branches: BRANCH_LABELS,
  cities: CITY_LABELS,
  productLines: PRODUCT_LINE_LABELS,
  payments: PAYMENT_LABELS,
  customerTypes: CUSTOMER_TYPE_LABELS,
}

export function FilterBar({ filters, options, onChange, onReset }: FilterBarProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const arrayKeys: ArrayFilterKey[] = ['branches', 'cities', 'productLines', 'payments', 'customerTypes']

  const activeChips = arrayKeys.flatMap((key) =>
    (filters[key] as string[]).map((value) => ({
      key,
      value,
      label: LABEL_MAPS[key]?.[value] ?? value,
    })),
  )
  const hasRange = filters.minTotal !== null || filters.maxTotal !== null
  const activeCount = activeChips.length + (filters.flaggedOnly ? 1 : 0) + (hasRange ? 1 : 0)
  const canReset = activeCount > 0 || filters.search.trim() !== ''

  const rangeValue: [number, number] = [
    filters.minTotal ?? options.minTotal,
    filters.maxTotal ?? options.maxTotal,
  ]

  function toggleField<K extends ArrayFilterKey>(key: K, value: Filters[K][number]) {
    onChange((previous) => ({
      ...previous,
      [key]: toggleValue(previous[key] as Filters[K][number][], value) as Filters[K],
    }))
  }

  function clearField(key: ArrayFilterKey) {
    onChange((previous) => ({ ...previous, [key]: [] }))
  }

  function changeRange(next: [number, number]) {
    const [lo, hi] = next
    onChange((previous) => ({
      ...previous,
      minTotal: lo <= options.minTotal ? null : lo,
      maxTotal: hi >= options.maxTotal ? null : hi,
    }))
  }

  function clearRange() {
    onChange((previous) => ({ ...previous, minTotal: null, maxTotal: null }))
  }

  return (
    <div className="card-surface">
      <div className="flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <label htmlFor="search" className="sr-only">
            ค้นหาเลขที่ใบเสร็จหรือรายละเอียด
          </label>
          <Input
            id="search"
            value={filters.search}
            onChange={(event) => {
              const value = event.target.value
              onChange((previous) => ({ ...previous, search: value }))
            }}
            placeholder="ค้นหา เช่น เลขที่ใบเสร็จ, สาขา, หมวดสินค้า, วิธีชำระเงิน"
            className="h-10 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={panelId}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-[length:var(--text-sm)] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none',
              open || activeCount > 0
                ? 'border-brand bg-soft text-brand'
                : 'border-input bg-card text-ink hover:bg-paper',
            )}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            ตัวกรอง
            {activeCount > 0 ? (
              <span className="num grid min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[13px] leading-5 font-semibold text-on-brand">
                {activeCount}
              </span>
            ) : null}
            <ChevronDown
              className={cn('size-4 transition-transform', open && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={!canReset}
            className="h-10 rounded-lg px-3 text-[length:var(--text-sm)] font-medium text-ink-soft transition-colors hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40"
          >
            ล้างทั้งหมด
          </button>
        </div>
      </div>

      {activeChips.length > 0 || filters.flaggedOnly || hasRange ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-2.5">
          <span className="eyebrow mr-1">เลือกอยู่</span>
          {activeChips.map((chip) => (
            <button
              key={`${chip.key}-${chip.value}`}
              type="button"
              onClick={() => toggleField(chip.key, chip.value as never)}
              aria-label={`นำ ${chip.label} ออก`}
              className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-[length:var(--text-micro)] font-medium text-brand transition-colors hover:bg-brand hover:text-on-brand focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none"
            >
              {chip.label}
              <X className="size-3" aria-hidden="true" />
            </button>
          ))}
          {filters.flaggedOnly ? (
            <button
              type="button"
              onClick={() => onChange((previous) => ({ ...previous, flaggedOnly: false }))}
              aria-label="นำเงื่อนไขแถวที่ติดธงคุณภาพออก"
              className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-[length:var(--text-micro)] font-medium text-brand transition-colors hover:bg-brand hover:text-on-brand focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none"
            >
              แถวที่ติดธงคุณภาพ
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
          {hasRange ? (
            <button
              type="button"
              onClick={clearRange}
              aria-label="นำเงื่อนไขช่วงยอดขายออก"
              className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-[length:var(--text-micro)] font-medium text-brand transition-colors hover:bg-brand hover:text-on-brand focus-visible:ring-2 focus-visible:ring-brand-mid focus-visible:outline-none"
            >
              {`ยอดขาย ${formatNumber(rangeValue[0], 2)} ถึง ${formatNumber(rangeValue[1], 2)}`}
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {open ? (
        <div id={panelId} className="flex flex-col gap-5 border-t border-border p-4">
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
            <ChipGroup
              label="หมวดสินค้า"
              values={options.productLines}
              selected={filters.productLines}
              renderLabel={(value) => PRODUCT_LINE_LABELS[value] ?? value}
              onToggle={(value) => toggleField('productLines', value)}
              onClear={() => clearField('productLines')}
            />
            <ChipGroup
              label="สาขา"
              values={options.branches}
              selected={filters.branches}
              renderLabel={(value) => BRANCH_LABELS[value] ?? value}
              onToggle={(value) => toggleField('branches', value)}
              onClear={() => clearField('branches')}
            />
            <ChipGroup
              label="เมือง"
              values={options.cities}
              selected={filters.cities}
              renderLabel={(value) => CITY_LABELS[value] ?? value}
              onToggle={(value) => toggleField('cities', value)}
              onClear={() => clearField('cities')}
            />
            <ChipGroup
              label="วิธีชำระเงิน"
              values={options.payments}
              selected={filters.payments}
              renderLabel={(value) => PAYMENT_LABELS[value] ?? value}
              onToggle={(value) => toggleField('payments', value)}
              onClear={() => clearField('payments')}
            />
            <ChipGroup
              label="ประเภทลูกค้า"
              values={options.customerTypes}
              selected={filters.customerTypes}
              renderLabel={(value) => CUSTOMER_TYPE_LABELS[value] ?? value}
              onToggle={(value) => toggleField('customerTypes', value)}
              onClear={() => clearField('customerTypes')}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[length:var(--text-sm)] font-medium text-ink">ช่วงยอดขายต่อใบเสร็จ</p>
              <p className="num text-[length:var(--text-micro)] text-ink-soft">
                {`${formatNumber(rangeValue[0], 2)} ถึง ${formatNumber(rangeValue[1], 2)} หน่วยเงินตามต้นทาง`}
              </p>
            </div>
            <RangeSlider
              min={options.minTotal}
              max={options.maxTotal}
              value={rangeValue}
              ariaLabels={['ยอดขายต่ำสุด', 'ยอดขายสูงสุด']}
              onChange={changeRange}
            />
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-4 md:flex-row md:items-center md:justify-between">
            <label className="flex w-fit items-center gap-2 text-[length:var(--text-sm)] text-ink">
              <input
                type="checkbox"
                checked={filters.flaggedOnly}
                onChange={(event) => {
                  const checked = event.target.checked
                  onChange((previous) => ({ ...previous, flaggedOnly: checked }))
                }}
                className="size-4 accent-[var(--primary)]"
              />
              เฉพาะแถวที่ติดธงคุณภาพ
            </label>
            <p className="text-[length:var(--text-micro)] text-ink-soft md:max-w-md md:text-right">
              ในกลุ่มเดียวกันเลือกได้หลายตัว (หรือ) ส่วนต่างกลุ่มต้องตรงครบทุกเงื่อนไข
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
