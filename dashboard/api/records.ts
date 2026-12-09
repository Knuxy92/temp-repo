import type { RecordsResponse } from '../src/lib/apiTypes.js'
import type { SaleRecord } from '../src/lib/schema.js'
import { withConnection } from './_lib/db.js'
import { handle, jsonResponse } from './_lib/http.js'
import { parsePaging, parseSelection } from './_lib/query.js'

const ROW_COLUMNS = `
  invoice_id AS invoiceId,
  branch,
  city,
  customer_type AS customerType,
  gender,
  product_line AS productLine,
  unit_price::DOUBLE AS unitPrice,
  quantity::INTEGER AS quantity,
  tax::DOUBLE AS tax,
  total::DOUBLE AS total,
  "date" AS date,
  "time" AS time,
  payment,
  cogs::DOUBLE AS cogs,
  gross_margin::DOUBLE AS grossMargin,
  gross_income::DOUBLE AS grossIncome,
  rating::DOUBLE AS rating,
  issue_flag::BOOLEAN AS issueFlag,
  issue_count::INTEGER AS issueCount`

export async function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const { searchParams } = new URL(request.url)
    const selection = parseSelection(searchParams)
    const { page, pageSize } = parsePaging(searchParams)

    const body = await withConnection(async (connection) => {
      const totalReader = await connection.runAndReadAll(
        `SELECT count(*)::INTEGER AS total FROM records ${selection.where}`,
        selection.params,
      )
      const total = Number(totalReader.getRowObjectsJson()[0].total)

      // pageSize/page ผ่านการตรวจเป็นจำนวนเต็มแล้ว จึงใส่ตรง ๆ ได้
      const rowsReader = await connection.runAndReadAll(
        `SELECT ${ROW_COLUMNS} FROM records ${selection.where} ORDER BY "date", "time", invoice_id LIMIT ${pageSize} OFFSET ${page * pageSize}`,
        selection.params,
      )

      const result: RecordsResponse = {
        total,
        page,
        pageSize,
        rows: rowsReader.getRowObjectsJson() as unknown as SaleRecord[],
      }
      return result
    })

    return jsonResponse(body, { cache: true })
  })
}
