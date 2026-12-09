import type { FilterOptions } from '../src/lib/filters.js'
import type { OptionsResponse } from '../src/lib/apiTypes.js'
import { withConnection } from './_lib/db.js'
import { handle, jsonResponse } from './_lib/http.js'
import { readMeta } from './_lib/meta.js'

export async function GET(): Promise<Response> {
  return handle(async () => {
    const options = await withConnection(async (connection) => {
      // เรียงตามลำดับที่เจอครั้งแรก ให้ตรงกับ buildFilterOptions ฝั่ง client
      const distinct = async (column: string): Promise<string[]> => {
        const reader = await connection.runAndReadAll(
          `SELECT ${column} AS v FROM records GROUP BY ${column} ORDER BY min("date" || ' ' || "time" || ' ' || invoice_id)`,
        )
        return reader.getRowObjectsJson().map((row) => String(row.v))
      }

      const [branches, cities, productLines, payments, customerTypes, range] = await Promise.all([
        distinct('branch'),
        distinct('city'),
        distinct('product_line'),
        distinct('payment'),
        distinct('customer_type'),
        connection.runAndReadAll(`SELECT min(total) AS minTotal, max(total) AS maxTotal FROM records`),
      ])

      const bounds = range.getRowObjectsJson()[0]
      const result: FilterOptions = {
        branches,
        cities,
        productLines,
        payments,
        customerTypes,
        minTotal: Number(bounds.minTotal),
        maxTotal: Number(bounds.maxTotal),
      }
      return result
    })

    const body: OptionsResponse = { options, meta: await readMeta() }
    return jsonResponse(body, { cache: true })
  })
}
