import {
  BRANCH_LABELS,
  CITY_LABELS,
  CUSTOMER_TYPE_LABELS,
  GENDER_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from './config'
import type { RecordsPayload, SaleRecord } from './schema'

export interface Filters {
  search: string
  branches: string[]
  cities: string[]
  productLines: string[]
  payments: string[]
  customerTypes: string[]
  flaggedOnly: boolean
  minTotal: number | null
  maxTotal: number | null
}

export interface FilterOptions {
  branches: string[]
  cities: string[]
  productLines: string[]
  payments: string[]
  customerTypes: string[]
  minTotal: number
  maxTotal: number
}

export interface Summary {
  count: number
  totalSales: number
  avgSales: number
  medianSales: number | null
  totalQuantity: number
  avgRating: number
  flaggedCount: number
  memberCount: number
}

export interface CategoryStat {
  name: string
  label: string
  count: number
  total: number
  avg: number
}

export interface ExplorerStats {
  productLines: CategoryStat[]
  branches: CategoryStat[]
  payments: CategoryStat[]
}

// ตรรกะกรอง/สรุปฝั่ง client เก็บไว้เป็นตัวอ้างอิง ใช้เทียบผล /api/* ใน scripts/verify-api-parity.mjs
export function toRecords(payload: RecordsPayload): SaleRecord[] {
  const { branch, city, customerType, gender, productLine, payment } = payload.dictionary

  return payload.rows.map((row) => ({
    invoiceId: row[0],
    branch: branch[row[1]] ?? '',
    city: city[row[2]] ?? '',
    customerType: customerType[row[3]] ?? '',
    gender: gender[row[4]] ?? '',
    productLine: productLine[row[5]] ?? '',
    unitPrice: row[6],
    quantity: row[7],
    tax: row[8],
    total: row[9],
    date: row[10],
    time: row[11],
    payment: payment[row[12]] ?? '',
    cogs: row[13],
    grossMargin: row[14],
    grossIncome: row[15],
    rating: row[16],
    issueFlag: row[17] === 1,
    issueCount: row[18],
  }))
}

export function createEmptyFilters(): Filters {
  return {
    search: '',
    branches: [],
    cities: [],
    productLines: [],
    payments: [],
    customerTypes: [],
    flaggedOnly: false,
    minTotal: null,
    maxTotal: null,
  }
}

export function buildFilterOptions(records: SaleRecord[]): FilterOptions {
  const unique = (getter: (record: SaleRecord) => string) => [...new Set(records.map(getter))]
  const totals = records.map((record) => record.total)

  return {
    branches: unique((record) => record.branch),
    cities: unique((record) => record.city),
    productLines: unique((record) => record.productLine),
    payments: unique((record) => record.payment),
    customerTypes: unique((record) => record.customerType),
    minTotal: totals.length === 0 ? 0 : Math.min(...totals),
    maxTotal: totals.length === 0 ? 0 : Math.max(...totals),
  }
}

// ต้องตรงกับ SEARCH_TEXT ใน api/_lib/db.ts ทุกตัวอักษร
const labelOf = (map: Record<string, string>, value: string) => map[value] ?? value

const haystackCache = new WeakMap<SaleRecord[], string[]>()

function getHaystacks(records: SaleRecord[]): string[] {
  let cached = haystackCache.get(records)
  if (cached === undefined) {
    cached = records.map((record) =>
      [
        record.invoiceId,
        record.branch,
        labelOf(BRANCH_LABELS, record.branch),
        record.city,
        labelOf(CITY_LABELS, record.city),
        record.customerType,
        labelOf(CUSTOMER_TYPE_LABELS, record.customerType),
        record.gender,
        labelOf(GENDER_LABELS, record.gender),
        record.productLine,
        labelOf(PRODUCT_LINE_LABELS, record.productLine),
        record.payment,
        labelOf(PAYMENT_LABELS, record.payment),
      ]
        .join(' ')
        .toLowerCase(),
    )
    haystackCache.set(records, cached)
  }
  return cached
}

function toSet(values: string[]): Set<string> | null {
  return values.length === 0 ? null : new Set(values)
}

export function applyFilters(records: SaleRecord[], filters: Filters): SaleRecord[] {
  const needle = filters.search.trim().toLowerCase()
  const haystacks = needle === '' ? null : getHaystacks(records)
  const branches = toSet(filters.branches)
  const cities = toSet(filters.cities)
  const productLines = toSet(filters.productLines)
  const payments = toSet(filters.payments)
  const customerTypes = toSet(filters.customerTypes)

  const out: SaleRecord[] = []
  for (let i = 0; i < records.length; i += 1) {
    const record = records[i]
    if (filters.flaggedOnly && !record.issueFlag) continue
    if (branches !== null && !branches.has(record.branch)) continue
    if (cities !== null && !cities.has(record.city)) continue
    if (productLines !== null && !productLines.has(record.productLine)) continue
    if (payments !== null && !payments.has(record.payment)) continue
    if (customerTypes !== null && !customerTypes.has(record.customerType)) continue
    if (filters.minTotal !== null && record.total < filters.minTotal) continue
    if (filters.maxTotal !== null && record.total > filters.maxTotal) continue
    if (haystacks !== null && !haystacks[i].includes(needle)) continue
    out.push(record)
  }
  return out
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const result = sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
  return Math.round(result * 100) / 100
}

export function summarize(records: SaleRecord[]): Summary {
  const totals = records.map((record) => record.total)
  const count = records.length
  const totalSales = totals.reduce((sum, value) => sum + value, 0)
  const ratingSum = records.reduce((sum, record) => sum + record.rating, 0)

  return {
    count,
    totalSales: Math.round(totalSales * 100) / 100,
    avgSales: count === 0 ? 0 : Math.round((totalSales / count) * 100) / 100,
    medianSales: median(totals),
    totalQuantity: records.reduce((sum, record) => sum + record.quantity, 0),
    avgRating: count === 0 ? 0 : Math.round((ratingSum / count) * 100) / 100,
    flaggedCount: records.filter((record) => record.issueFlag).length,
    memberCount: records.filter((record) => record.customerType === 'Member').length,
  }
}

function buildGroupStats(
  records: SaleRecord[],
  key: 'productLine' | 'branch' | 'payment',
  labelLookup: Record<string, string>,
): CategoryStat[] {
  const buckets = new Map<string, { count: number; total: number }>()
  for (const record of records) {
    const name = record[key]
    let bucket = buckets.get(name)
    if (bucket === undefined) {
      bucket = { count: 0, total: 0 }
      buckets.set(name, bucket)
    }
    bucket.count += 1
    bucket.total += record.total
  }

  return [...buckets.entries()]
    .map(([name, stat]) => ({
      name,
      label: labelLookup[name] ?? name,
      count: stat.count,
      total: Math.round(stat.total * 100) / 100,
      avg: Math.round((stat.total / stat.count) * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total)
}

export function buildExplorerStats(records: SaleRecord[]): ExplorerStats {
  return {
    productLines: buildGroupStats(records, 'productLine', PRODUCT_LINE_LABELS),
    branches: buildGroupStats(records, 'branch', BRANCH_LABELS),
    payments: buildGroupStats(records, 'payment', PAYMENT_LABELS),
  }
}
