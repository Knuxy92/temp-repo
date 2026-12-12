import type { ExplorerStats, FilterOptions, Summary } from './filters'
import type { DatasetMeta, SaleRecord } from './schema'

export const PAGE_SIZES = [100, 200, 500, 1000] as const
export const MAX_EXPORT_FORMATS = ['csv', 'xlsx'] as const
export type ExportFormat = (typeof MAX_EXPORT_FORMATS)[number]

export interface OptionsResponse {
  options: FilterOptions
  meta: DatasetMeta | null
}

export interface RecordsResponse {
  total: number
  page: number
  pageSize: number
  rows: SaleRecord[]
}

export interface SummaryResponse {
  total: number
  summary: Summary
  stats: ExplorerStats
}
