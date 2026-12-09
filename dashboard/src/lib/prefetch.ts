import { loadMeta, loadOverview } from '@/lib/data'

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
}

export function prefetchDashboardPage(): void {
  const run = () => {
    void import('@/pages/DashboardPage')
    void loadOverview().catch(() => {})
    void loadMeta().catch(() => {})
  }

  const idleWindow = window as IdleWindow

  if (typeof idleWindow.requestIdleCallback === 'function') {
    idleWindow.requestIdleCallback(run, { timeout: 2000 })
    return
  }

  window.setTimeout(run, 300)
}
