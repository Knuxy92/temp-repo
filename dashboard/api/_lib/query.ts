import type { DuckDBValue } from '@duckdb/node-api'
import {
  BRANCH_LABELS,
  CITY_LABELS,
  CUSTOMER_TYPE_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from '../../src/lib/config.js'
import { PAGE_SIZES } from '../../src/lib/apiTypes.js'
import { HttpError } from './http.js'

const MAX_VALUES = 30
const MAX_VALUE_LENGTH = 64
const MAX_SEARCH_LENGTH = 100

// คีย์ query string -> คอลัมน์ในตาราง (whitelist เท่านั้น ค่าทั้งหมดส่งเป็น parameter)
const LIST_FILTERS: { param: string; column: string; title: string; labels: Record<string, string> }[] = [
  { param: 'branch', column: 'branch', title: 'สาขา', labels: BRANCH_LABELS },
  { param: 'city', column: 'city', title: 'เมือง', labels: CITY_LABELS },
  { param: 'productLine', column: 'product_line', title: 'หมวดสินค้า', labels: PRODUCT_LINE_LABELS },
  { param: 'payment', column: 'payment', title: 'วิธีชำระเงิน', labels: PAYMENT_LABELS },
  {
    param: 'customerType',
    column: 'customer_type',
    title: 'ประเภทลูกค้า',
    labels: CUSTOMER_TYPE_LABELS,
  },
]

export interface Selection {
  /** ประโยค WHERE พร้อมใช้ (ว่างถ้าไม่มีเงื่อนไข) */
  where: string
  params: DuckDBValue[]
  /** คำอธิบายเงื่อนไขเป็นภาษาไทย ใช้ในชีตสรุปตอน export */
  description: string[]
}

function readList(params: URLSearchParams, key: string): string[] {
  const values = params.getAll(key)
  if (values.length > MAX_VALUES) throw new HttpError(400, `ตัวกรอง ${key} มีค่าเกิน ${MAX_VALUES} รายการ`)
  for (const value of values) {
    if (value.length > MAX_VALUE_LENGTH) throw new HttpError(400, `ค่าของ ${key} ยาวเกินกำหนด`)
  }
  return values
}

function readNumber(params: URLSearchParams, key: string): number | null {
  const raw = params.get(key)
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value < 0) {
    throw new HttpError(400, `ตัวกรอง ${key} ต้องเป็นจำนวนที่ไม่ติดลบ`)
  }
  return value
}

export function parseSelection(params: URLSearchParams): Selection {
  const clauses: string[] = []
  const values: DuckDBValue[] = []
  const description: string[] = []

  const search = (params.get('q') ?? '').trim().toLowerCase()
  if (search.length > MAX_SEARCH_LENGTH) throw new HttpError(400, 'คำค้นยาวเกินกำหนด')
  if (search !== '') {
    clauses.push('contains(search_text, ?)')
    values.push(search)
    description.push(`ค้นหา: ${search}`)
  }

  for (const filter of LIST_FILTERS) {
    const selected = readList(params, filter.param)
    if (selected.length === 0) continue
    clauses.push(`${filter.column} IN (${selected.map(() => '?').join(', ')})`)
    values.push(...selected)
    description.push(`${filter.title}: ${selected.map((v) => filter.labels[v] ?? v).join(', ')}`)
  }

  const minTotal = readNumber(params, 'minTotal')
  if (minTotal !== null) {
    clauses.push('total >= ?')
    values.push(minTotal)
    description.push(`ยอดรวมตั้งแต่ ${minTotal}`)
  }

  const maxTotal = readNumber(params, 'maxTotal')
  if (maxTotal !== null) {
    clauses.push('total <= ?')
    values.push(maxTotal)
    description.push(`ยอดรวมถึง ${maxTotal}`)
  }

  if (params.get('flagged') === '1') {
    clauses.push('issue_flag = true')
    description.push('เฉพาะแถวที่ติดธงคุณภาพ')
  }

  return {
    where: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params: values,
    description,
  }
}

export function parsePaging(params: URLSearchParams): { page: number; pageSize: number } {
  const pageSize = Number(params.get('pageSize') ?? PAGE_SIZES[0])
  if (!(PAGE_SIZES as readonly number[]).includes(pageSize)) {
    throw new HttpError(400, `pageSize ต้องเป็นหนึ่งใน ${PAGE_SIZES.join(', ')}`)
  }
  const page = Number(params.get('page') ?? 0)
  if (!Number.isInteger(page) || page < 0 || page > 100_000) {
    throw new HttpError(400, 'page ต้องเป็นจำนวนเต็มตั้งแต่ 0')
  }
  return { page, pageSize }
}
