import { useEffect, useState } from 'react'
import { fetchOptions, fetchRecords, fetchSummary } from '@/lib/api'
import type { RecordsResponse, SummaryResponse } from '@/lib/apiTypes'
import type { ExplorerStats, FilterOptions, Filters, Summary } from '@/lib/filters'
import type { DatasetMeta, SaleRecord } from '@/lib/schema'

const EMPTY_OPTIONS: FilterOptions = {
  branches: [],
  cities: [],
  productLines: [],
  payments: [],
  customerTypes: [],
  minTotal: 0,
  maxTotal: 0,
}

const EMPTY_STATS: ExplorerStats = { productLines: [], branches: [], payments: [] }
const NO_ROWS: SaleRecord[] = []

interface ExplorerData {
  options: FilterOptions
  meta: DatasetMeta | null
  /** จำนวนแถวที่ตรงตัวกรอง (0 จนกว่าจะโหลดเสร็จ) */
  total: number
  rows: SaleRecord[]
  summary: Summary | null
  stats: ExplorerStats
  /** ยังไม่มีข้อมูลชุดแรกเลย */
  loading: boolean
  /** กำลังคำนวณสรุป/กราฟใหม่หลังเปลี่ยนตัวกรอง */
  summaryFetching: boolean
  /** กำลังโหลดแถวของหน้าที่เลือก */
  pageFetching: boolean
  error: string | null
}

// ผลแต่ละชุดจำว่าเป็นของคำขอไหน (key) สถานะ "กำลังโหลด" จึงคำนวณจากการที่ key ยังไม่ตรง
// ไม่ต้องเก็บ flag แยก และข้อมูลเดิมยังแสดงต่อได้ระหว่างรอชุดใหม่
interface SummaryState {
  filters: Filters
  data: SummaryResponse | null
  error: string | null
}

interface RecordsState {
  filters: Filters
  page: number
  pageSize: number
  data: RecordsResponse | null
  error: string | null
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ'
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

export function useExplorerData(filters: Filters, page: number, pageSize: number): ExplorerData {
  const [options, setOptions] = useState<FilterOptions | null>(null)
  const [meta, setMeta] = useState<DatasetMeta | null>(null)
  const [optionsError, setOptionsError] = useState<string | null>(null)
  const [summaryState, setSummaryState] = useState<SummaryState | null>(null)
  const [recordsState, setRecordsState] = useState<RecordsState | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchOptions(controller.signal)
      .then((response) => {
        setOptions(response.options)
        setMeta(response.meta)
      })
      .catch((reason: unknown) => {
        if (!isAbort(reason)) setOptionsError(describe(reason))
      })
    return () => controller.abort()
  }, [])

  // สรุปและกราฟเปลี่ยนตามตัวกรองเท่านั้น ไม่ต้องคำนวณใหม่ตอนเปลี่ยนหน้า
  useEffect(() => {
    const controller = new AbortController()
    fetchSummary(filters, controller.signal)
      .then((data) => setSummaryState({ filters, data, error: null }))
      .catch((reason: unknown) => {
        if (isAbort(reason)) return
        setSummaryState((previous) => ({ filters, data: previous?.data ?? null, error: describe(reason) }))
      })
    return () => controller.abort()
  }, [filters])

  useEffect(() => {
    const controller = new AbortController()
    fetchRecords(filters, page, pageSize, controller.signal)
      .then((data) => setRecordsState({ filters, page, pageSize, data, error: null }))
      .catch((reason: unknown) => {
        if (isAbort(reason)) return
        setRecordsState((previous) => ({
          filters,
          page,
          pageSize,
          data: previous?.data ?? null,
          error: describe(reason),
        }))
      })
    return () => controller.abort()
  }, [filters, page, pageSize])

  const summaryFetching = summaryState?.filters !== filters
  const pageFetching =
    recordsState?.filters !== filters || recordsState.page !== page || recordsState.pageSize !== pageSize
  const error = optionsError ?? summaryState?.error ?? recordsState?.error ?? null

  return {
    options: options ?? EMPTY_OPTIONS,
    meta,
    total: recordsState?.data?.total ?? 0,
    rows: recordsState?.data?.rows ?? NO_ROWS,
    summary: summaryState?.data?.summary ?? null,
    stats: summaryState?.data?.stats ?? EMPTY_STATS,
    loading: recordsState === null && summaryState === null && error === null,
    summaryFetching,
    pageFetching,
    error,
  }
}
