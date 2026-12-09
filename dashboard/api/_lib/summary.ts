import type { DuckDBConnection } from '@duckdb/node-api'
import {
  BRANCH_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from '../../src/lib/config.js'
import type { CategoryStat, ExplorerStats, Summary } from '../../src/lib/filters.js'
import type { Selection } from './query.js'

const SUMMARY_SQL = `
  SELECT
    count(*)::INTEGER AS count,
    coalesce(sum(total), 0) AS totalSales,
    coalesce(avg(total), 0) AS avgSales,
    median(total) AS medianSales,
    coalesce(sum(quantity), 0)::INTEGER AS totalQuantity,
    coalesce(avg(rating), 0) AS avgRating,
    (count(*) FILTER (WHERE issue_flag = true))::INTEGER AS flaggedCount,
    (count(*) FILTER (WHERE customer_type = 'Member'))::INTEGER AS memberCount
  FROM records`

const round2 = (value: number): number => Math.round(value * 100) / 100

export async function loadSummary(connection: DuckDBConnection, selection: Selection): Promise<Summary> {
  const row = (
    await connection.runAndReadAll(`${SUMMARY_SQL} ${selection.where}`, selection.params)
  ).getRowObjectsJson()[0]

  return {
    count: Number(row.count),
    totalSales: round2(Number(row.totalSales)),
    avgSales: round2(Number(row.avgSales)),
    medianSales: row.medianSales === null ? null : round2(Number(row.medianSales)),
    totalQuantity: Number(row.totalQuantity),
    avgRating: round2(Number(row.avgRating)),
    flaggedCount: Number(row.flaggedCount),
    memberCount: Number(row.memberCount),
  }
}

function groupSql(dim: string, column: string, where: string): string {
  return `SELECT '${dim}' AS dim, ${column} AS name, total FROM records ${where}`
}

export async function loadStats(connection: DuckDBConnection, selection: Selection): Promise<ExplorerStats> {
  const groups = (
    await connection.runAndReadAll(
      `SELECT dim, name,
         count(*)::INTEGER AS count,
         sum(total) AS total
       FROM (
         ${groupSql('productLine', 'product_line', selection.where)}
         UNION ALL ${groupSql('branch', 'branch', selection.where)}
         UNION ALL ${groupSql('payment', 'payment', selection.where)}
       )
       GROUP BY dim, name
       ORDER BY dim, name`,
      [...selection.params, ...selection.params, ...selection.params],
    )
  ).getRowObjectsJson()

  const build = (dim: string, labels: Record<string, string>): CategoryStat[] =>
    groups
      .filter((row) => row.dim === dim)
      .map((row) => {
        const name = String(row.name)
        const count = Number(row.count)
        const total = Number(row.total)
        return {
          name,
          label: labels[name] ?? name,
          count,
          total: round2(total),
          avg: round2(total / count),
        }
      })
      .sort((a, b) => b.total - a.total)

  return {
    productLines: build('productLine', PRODUCT_LINE_LABELS),
    branches: build('branch', BRANCH_LABELS),
    payments: build('payment', PAYMENT_LABELS),
  }
}
