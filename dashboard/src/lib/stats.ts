export function quantile(values: number[], p: number): number {
  if (values.length === 0) throw new Error('quantile requires a non-empty array')
  if (p < 0 || p > 1) throw new Error('quantile requires p in [0, 1]')
  const sorted = [...values].sort((a, b) => a - b)
  const pos = (sorted.length - 1) * p
  const base = Math.floor(pos)
  const rest = pos - base
  const next = sorted[base + 1]
  return next === undefined ? sorted[base] : sorted[base] + rest * (next - sorted[base])
}

export interface HistogramBin {
  x0: number
  x1: number
  count: number
}

export function histogramBins(values: number[], binCount: number): HistogramBin[] {
  if (values.length === 0 || binCount <= 0) return []
  let min = values[0]
  let max = values[0]
  for (const value of values) {
    if (value < min) min = value
    if (value > max) max = value
  }
  if (min === max) {
    return [{ x0: min, x1: max, count: values.length }]
  }
  const width = (max - min) / binCount
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    count: 0,
  }))
  for (const value of values) {
    const index = Math.min(Math.floor((value - min) / width), binCount - 1)
    bins[index].count += 1
  }
  return bins
}

function stdDev(values: number[], mean: number): number {
  if (values.length < 2) return 0
  let sum = 0
  for (const value of values) sum += (value - mean) ** 2
  return Math.sqrt(sum / (values.length - 1))
}

function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI)
}

export interface KdePoint {
  x: number
  density: number
}

export function kde(values: number[], points = 64, bandwidth?: number): KdePoint[] {
  if (values.length < 2 || points < 2) return []
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const sorted = [...values].sort((a, b) => a - b)
  const q1 = quantile(sorted, 0.25)
  const q3 = quantile(sorted, 0.75)
  const sigma = stdDev(values, mean)
  const silverman = 0.9 * Math.min(sigma, sigma === 0 ? sigma : (q3 - q1) / 1.34) * values.length ** (-1 / 5)
  const h = bandwidth ?? (silverman > 0 ? silverman : sigma > 0 ? sigma : 1)
  if (h <= 0) return []

  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  const start = min - 3 * h
  const stop = max + 3 * h
  const step = (stop - start) / (points - 1)
  const out: KdePoint[] = []
  for (let i = 0; i < points; i += 1) {
    const x = start + i * step
    let density = 0
    for (const value of values) density += normalPdf((x - value) / h)
    density /= values.length * h
    out.push({ x, density })
  }
  return out
}

function averageRanks(values: number[]): number[] {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value)
  const ranks = new Array<number>(values.length)
  let i = 0
  while (i < order.length) {
    let j = i
    while (j + 1 < order.length && order[j + 1].value === order[i].value) j += 1
    const rank = (i + j) / 2 + 1
    for (let k = i; k <= j; k += 1) ranks[order[k].index] = rank
    i = j + 1
  }
  return ranks
}

function correlation(a: number[], b: number[]): number {
  const n = a.length
  if (n === 0 || n !== b.length) return Number.NaN
  const meanA = a.reduce((sum, value) => sum + value, 0) / n
  const meanB = b.reduce((sum, value) => sum + value, 0) / n
  let cov = 0
  let varA = 0
  let varB = 0
  for (let i = 0; i < n; i += 1) {
    const da = a[i] - meanA
    const db = b[i] - meanB
    cov += da * db
    varA += da * da
    varB += db * db
  }
  if (varA === 0 || varB === 0) return Number.NaN
  return cov / Math.sqrt(varA * varB)
}

export function pearson(a: number[], b: number[]): number {
  return correlation(a, b)
}

export function spearman(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return Number.NaN
  return correlation(averageRanks(a), averageRanks(b))
}

export interface SwarmPoint {
  value: number
  offset: number
}

export function beeswarmLayout(valuesInPixels: number[], radius: number): SwarmPoint[] {
  const sorted = valuesInPixels
    .map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value)
  const placed: SwarmPoint[] = new Array(valuesInPixels.length)
  const done: { y: number; offset: number }[] = []
  const diameter = radius * 2
  for (const item of sorted) {
    let offset = 0
    let step = 0
    outer: while (true) {
      for (const sign of step === 0 ? [1] : [1, -1]) {
        const candidate = step * diameter * sign
        let ok = true
        for (const other of done) {
          const dx = candidate - other.offset
          const dy = item.value - other.y
          if (dx * dx + dy * dy < diameter * diameter) {
            ok = false
            break
          }
        }
        if (ok) {
          offset = candidate
          break outer
        }
      }
      step += 1
    }
    done.push({ y: item.value, offset })
    placed[item.index] = { value: item.value, offset }
  }
  return placed
}
