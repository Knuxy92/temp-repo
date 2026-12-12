import type { ExportFormat, OptionsResponse, RecordsResponse, SummaryResponse } from './apiTypes'
import type { Filters } from './filters'

// แปลงตัวกรองเป็น query string ของ /api/* (ลำดับคงที่ เพื่อให้ cache ของ CDN โดนซ้ำได้)
export function filtersToParams(filters: Filters): URLSearchParams {
  const params = new URLSearchParams()
  const search = filters.search.trim()
  if (search !== '') params.set('q', search)
  for (const value of filters.branches) params.append('branch', value)
  for (const value of filters.cities) params.append('city', value)
  for (const value of filters.productLines) params.append('productLine', value)
  for (const value of filters.payments) params.append('payment', value)
  for (const value of filters.customerTypes) params.append('customerType', value)
  if (filters.minTotal !== null) params.set('minTotal', String(filters.minTotal))
  if (filters.maxTotal !== null) params.set('maxTotal', String(filters.maxTotal))
  if (filters.flaggedOnly) params.set('flagged', '1')
  return params
}

async function getJson<T>(path: string, params: URLSearchParams, signal?: AbortSignal): Promise<T> {
  const query = params.toString()
  const response = await fetch(query === '' ? path : `${path}?${query}`, { signal })

  if (!response.ok) {
    let message = `เรียกข้อมูลไม่สำเร็จ (รหัส ${response.status})`
    try {
      const body = (await response.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // ไม่ใช่ JSON ก็ใช้ข้อความตั้งต้น
    }
    throw new Error(message)
  }

  return (await response.json()) as T
}

export function fetchOptions(signal?: AbortSignal): Promise<OptionsResponse> {
  return getJson<OptionsResponse>('/api/options', new URLSearchParams(), signal)
}

export function fetchRecords(
  filters: Filters,
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<RecordsResponse> {
  const params = filtersToParams(filters)
  params.set('page', String(page))
  params.set('pageSize', String(pageSize))
  return getJson<RecordsResponse>('/api/records', params, signal)
}

export function fetchSummary(filters: Filters, signal?: AbortSignal): Promise<SummaryResponse> {
  return getJson<SummaryResponse>('/api/summary', filtersToParams(filters), signal)
}

export function exportUrl(format: ExportFormat, filters: Filters): string {
  const params = filtersToParams(filters)
  params.set('format', format)
  return `/api/export?${params.toString()}`
}

// ให้เบราว์เซอร์ดาวน์โหลดตรงจาก server แบบ stream ไม่ต้องถือไฟล์ทั้งก้อนในหน่วยความจำของหน้าเว็บ
export function startDownload(url: string): void {
  const link = document.createElement('a')
  link.href = url
  link.rel = 'noopener'
  link.download = ''
  document.body.append(link)
  link.click()
  link.remove()
}
