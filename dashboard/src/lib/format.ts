export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatPercent(value: number, decimals = 1): string {
  return `${formatNumber(value * 100, decimals)}%`
}

export function formatCompact(value: number): string {
  if (value >= 1_000_000_000_000) return `${formatNumber(value / 1_000_000_000_000, 2)}T`
  if (value >= 1_000_000_000) return `${formatNumber(value / 1_000_000_000, 1)}B`
  if (value >= 1_000_000) return `${formatNumber(value / 1_000_000, 0)}M`
  if (value >= 1_000) return `${formatNumber(value / 1_000, 0)}K`
  return formatNumber(value, 0)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, 0)} KB`
  return `${formatNumber(bytes / (1024 * 1024), 2)} MB`
}

export function formatIsoDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`)
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}
