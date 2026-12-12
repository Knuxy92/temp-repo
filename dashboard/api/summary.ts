import type { SummaryResponse } from '../src/lib/apiTypes.js'
import { withConnection } from './_lib/db.js'
import { handle, jsonResponse } from './_lib/http.js'
import { parseSelection } from './_lib/query.js'
import { loadStats, loadSummary } from './_lib/summary.js'

export async function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const selection = parseSelection(new URL(request.url).searchParams)

    const body = await withConnection(async (connection) => {
      const summary = await loadSummary(connection, selection)
      const stats = await loadStats(connection, selection)
      const result: SummaryResponse = { total: summary.count, summary, stats }
      return result
    })

    return jsonResponse(body, { cache: true })
  })
}
