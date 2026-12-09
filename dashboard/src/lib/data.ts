import { META_ENDPOINT, OVERVIEW_ENDPOINT } from './config'
import type { DatasetMeta, OverviewData } from './schema'

let overviewPromise: Promise<OverviewData> | null = null
let metaPromise: Promise<DatasetMeta> | null = null

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`โหลดข้อมูลไม่สำเร็จ รหัสสถานะ ${response.status} จาก ${url}`)
  }
  return (await response.json()) as T
}

export function loadOverview(): Promise<OverviewData> {
  overviewPromise ??= fetchJson<OverviewData>(OVERVIEW_ENDPOINT).catch((error: unknown) => {
    overviewPromise = null
    throw error
  })
  return overviewPromise
}

export function loadMeta(): Promise<DatasetMeta> {
  metaPromise ??= fetchJson<DatasetMeta>(META_ENDPOINT).catch((error: unknown) => {
    metaPromise = null
    throw error
  })
  return metaPromise
}
