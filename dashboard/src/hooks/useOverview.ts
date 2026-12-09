import { useEffect, useState } from 'react'
import { loadMeta, loadOverview } from '@/lib/data'
import type { DatasetMeta, OverviewData } from '@/lib/schema'

interface OverviewState {
  overview: OverviewData | null
  meta: DatasetMeta | null
  loading: boolean
  error: string | null
}

const INITIAL_STATE: OverviewState = {
  overview: null,
  meta: null,
  loading: true,
  error: null,
}

export function useOverview(): OverviewState {
  const [state, setState] = useState<OverviewState>(INITIAL_STATE)

  useEffect(() => {
    let active = true

    Promise.all([loadOverview(), loadMeta()])
      .then(([overview, meta]) => {
        if (!active) return
        setState({ overview, meta, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          ...INITIAL_STATE,
          loading: false,
          error: error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ',
        })
      })

    return () => {
      active = false
    }
  }, [])

  return state
}
