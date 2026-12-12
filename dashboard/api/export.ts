import { PassThrough, Readable } from 'node:stream'
import type { DuckDBConnection } from '@duckdb/node-api'
import ExcelJS from 'exceljs'
import { MAX_EXPORT_FORMATS, type ExportFormat } from '../src/lib/apiTypes.js'
import type { DatasetMeta } from '../src/lib/schema.js'
import type { Summary } from '../src/lib/filters.js'
import { MONEY_UNIT } from '../src/lib/config.js'
import { openConnection } from './_lib/db.js'
import { HttpError, handle } from './_lib/http.js'
import { readMeta } from './_lib/meta.js'
import { parseSelection, type Selection } from './_lib/query.js'
import { loadSummary } from './_lib/summary.js'

type Cell = string | number | null

interface ExportColumn {
  header: string
  sql: string
  width: number
}

const yesNo = (column: string) => `CASE WHEN ${column} THEN 1 ELSE 0 END`

// ลำดับตรงกับไฟล์ CSV ต้นทางและ SaleRow ใน src/lib/schema.ts
const COLUMNS: ExportColumn[] = [
  { header: 'Invoice ID', sql: 'invoice_id', width: 16 },
  { header: 'Branch', sql: 'branch', width: 10 },
  { header: 'City', sql: 'city', width: 14 },
  { header: 'Customer type', sql: 'customer_type', width: 16 },
  { header: 'Gender', sql: 'gender', width: 12 },
  { header: 'Product line', sql: 'product_line', width: 24 },
  { header: 'Unit price', sql: 'unit_price::DOUBLE', width: 12 },
  { header: 'Quantity', sql: 'quantity::INTEGER', width: 10 },
  { header: 'Tax 5%', sql: 'tax::DOUBLE', width: 12 },
  { header: 'Total', sql: 'total::DOUBLE', width: 12 },
  { header: 'Date', sql: '"date"', width: 12 },
  { header: 'Time', sql: '"time"', width: 10 },
  { header: 'Payment', sql: 'payment', width: 14 },
  { header: 'cogs', sql: 'cogs::DOUBLE', width: 12 },
  { header: 'gross margin percentage', sql: 'gross_margin::DOUBLE', width: 24 },
  { header: 'gross income', sql: 'gross_income::DOUBLE', width: 14 },
  { header: 'Rating', sql: 'rating::DOUBLE', width: 10 },
  { header: 'issue_flag', sql: yesNo('issue_flag'), width: 12 },
  { header: 'issue_count', sql: 'issue_count::INTEGER', width: 12 },
]

const DICTIONARY: [string, string, string, string][] = [
  ['Invoice ID', 'เลขที่ใบเสร็จ ใช้เป็นคีย์หลัก', 'ข้อความไม่ซ้ำ 1,000 รายการ', 'ไม่มีข้อมูลส่วนบุคคล'],
  ['Branch', 'สาขาที่ออกใบเสร็จ', 'A, B, C', ''],
  ['City', 'เมืองของสาขา', 'Yangon, Mandalay, Naypyitaw', 'หนึ่งสาขาจับคู่หนึ่งเมือง'],
  ['Customer type', 'ประเภทลูกค้า', 'Member, Normal', ''],
  ['Gender', 'เพศของลูกค้า', 'Female, Male', ''],
  ['Product line', 'หมวดสินค้าที่ขาย', '6 หมวด', ''],
  ['Unit price', 'ราคาต่อหน่วย', MONEY_UNIT, ''],
  ['Quantity', 'จำนวนชิ้นในใบเสร็จ', 'จำนวนเต็ม 1 ถึง 10', ''],
  ['Tax 5%', 'ภาษีห้าเปอร์เซ็นต์ของต้นทุน', MONEY_UNIT, 'เท่ากับห้าเปอร์เซ็นต์ของ cogs'],
  ['Total', 'ยอดรวมที่ลูกค้าจ่าย', MONEY_UNIT, 'เท่ากับ cogs + Tax 5%'],
  ['Date', 'วันที่ออกใบเสร็จ', 'YYYY-MM-DD', ''],
  ['Time', 'เวลาที่ออกใบเสร็จ', 'HH:MM', ''],
  ['Payment', 'วิธีชำระเงิน', 'Cash, Credit card, Ewallet', ''],
  ['cogs', 'ต้นทุนสินค้าก่อนภาษี', MONEY_UNIT, 'เท่ากับ Unit price × Quantity'],
  ['gross margin percentage', 'อัตรากำไรขั้นต้น', 'เปอร์เซ็นต์', 'ค่าคงที่ทุกแถว ไม่ใช้วิเคราะห์ความต่าง'],
  ['gross income', 'กำไรขั้นต้น', MONEY_UNIT, 'เท่ากับ Tax 5%'],
  ['Rating', 'คะแนนความพึงพอใจ', '4.0 ถึง 10.0', ''],
  ['issue_flag', 'ธงว่าแถวนี้มีตัวเลขที่ไม่เป็นบวก', '1 = ติดธง, 0 = ไม่ติด', 'แถวที่ติดธงยังคงอยู่ ไม่ถูกตัดทิ้ง'],
  ['issue_count', 'จำนวนช่องที่ติดเงื่อนไขในแถวนั้น', 'จำนวนเต็ม 0 ขึ้นไป', ''],
]

// ป้องกันการฉีดสูตรในโปรแกรมสเปรดชีต (CSV Formula Injection)
const FORMULA_PREFIX = /^[=+\-@\t\r]/

function csvField(value: Cell): string {
  if (value === null) return ''
  let text = String(value)
  if (typeof value === 'string' && FORMULA_PREFIX.test(text)) text = `'${text}`
  if (!/[",\n\r]/.test(text)) return text
  return `"${text.replaceAll('"', '""')}"`
}

async function* iterateRows(connection: DuckDBConnection, selection: Selection): AsyncGenerator<Cell[]> {
  const select = COLUMNS.map((column) => column.sql).join(', ')
  const result = await connection.stream(
    `SELECT ${select} FROM records ${selection.where} ORDER BY "date", "time", invoice_id`,
    selection.params,
  )
  for await (const chunk of result.yieldRowsJs()) {
    for (const row of chunk) yield row as Cell[]
  }
}

function downloadHeaders(contentType: string, filename: string): Headers {
  return new Headers({
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
}

function csvResponse(connection: DuckDBConnection, selection: Selection, filename: string): Response {
  const encoder = new TextEncoder()

  const lines = (async function* () {
    try {
      yield `${COLUMNS.map((column) => column.header).join(',')}\n`
      let buffer: string[] = []
      for await (const row of iterateRows(connection, selection)) {
        buffer.push(row.map(csvField).join(','))
        if (buffer.length >= 2000) {
          yield `${buffer.join('\n')}\n`
          buffer = []
        }
      }
      if (buffer.length > 0) yield `${buffer.join('\n')}\n`
    } finally {
      connection.disconnectSync()
    }
  })()

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await lines.next()
      if (next.done) controller.close()
      else controller.enqueue(encoder.encode(next.value))
    },
    async cancel() {
      await lines.return(undefined)
    },
  })

  return new Response(body, {
    headers: downloadHeaders('text/csv; charset=utf-8', filename),
  })
}

function boldRow(row: ExcelJS.Row): void {
  row.font = { bold: true }
}

function writeSummarySheet(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  input: { selection: Selection; summary: Summary; meta: DatasetMeta | null; exported: number },
): void {
  const { selection, summary, meta, exported } = input
  const sheet = workbook.addWorksheet('สรุป')
  sheet.columns = [{ width: 34 }, { width: 82 }]

  const put = (label: string, value: string | number | null, numFmt?: string, bold = false): void => {
    const row = sheet.addRow([label, value])
    row.getCell(1).font = { bold: true }
    row.getCell(2).alignment = { wrapText: true, vertical: 'top', horizontal: 'left' }
    if (numFmt) row.getCell(2).numFmt = numFmt
    if (bold) boldRow(row)
    row.commit()
  }
  const blank = (): void => {
    sheet.addRow([]).commit()
  }

  const title = sheet.addRow(['แดชบอร์ดยอดขายซูเปอร์มาร์เก็ต: ส่งออกกลุ่มที่เลือก'])
  title.font = { bold: true, size: 14 }
  title.commit()
  blank()

  put('ที่มาข้อมูล', 'ชุดข้อมูลยอดขายซูเปอร์มาร์เก็ต 1,000 ใบเสร็จ')
  if (meta) {
    put('ไฟล์ข้อมูลต้นทาง', meta.source)
    put('จำนวนแถวในชุดข้อมูล', meta.rowCount, '#,##0')
  }
  put('จำนวนแถวที่ส่งออก', exported, '#,##0')
  put('เงื่อนไขที่ใช้กรอง', selection.description.length > 0 ? selection.description.join('\n') : 'ไม่มี (ทั้งชุดข้อมูล)')
  blank()

  const heading = sheet.addRow(['สรุปกลุ่มที่เลือก'])
  heading.font = { bold: true, size: 12 }
  heading.commit()
  put('จำนวนใบเสร็จ (ใบ)', summary.count, '#,##0')
  put(`ยอดขายรวม (${MONEY_UNIT})`, summary.totalSales, '#,##0.00')
  put(`ยอดขายเฉลี่ยต่อใบ (${MONEY_UNIT})`, summary.avgSales, '#,##0.00')
  put(`ยอดขายมัธยฐาน (${MONEY_UNIT})`, summary.medianSales, '#,##0.00')
  put('จำนวนชิ้นรวม (ชิ้น)', summary.totalQuantity, '#,##0')
  put('คะแนนความพึงพอใจเฉลี่ย', summary.avgRating, '0.00')
  put('แถวที่ติดธงคุณภาพ (ใบ)', summary.flaggedCount, '#,##0')
  put('ใบเสร็จของลูกค้าสมาชิก (ใบ)', summary.memberCount, '#,##0')
  blank()

  put(
    'หมายเหตุ',
    'ตัวเลขเงินทุกคอลัมน์ใช้หน่วยเงินตามต้นทาง เพราะไฟล์ต้นทางไม่ระบุสกุลเงิน และแถวที่ติดธง issue_flag ยังคงอยู่ในชุดข้อมูล ดูความหมายแต่ละคอลัมน์ในชีต "คำอธิบายคอลัมน์"',
  )
  sheet.commit()
}

async function writeDataSheet(
  workbook: ExcelJS.stream.xlsx.WorkbookWriter,
  connection: DuckDBConnection,
  selection: Selection,
): Promise<void> {
  const sheet = workbook.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = COLUMNS.map((column) => ({ key: column.header, width: column.width }))
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } }

  const header = sheet.addRow(COLUMNS.map((column) => column.header))
  header.font = { bold: true }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF6' } }
  header.commit()

  for await (const values of iterateRows(connection, selection)) {
    sheet.addRow(values).commit()
  }
  sheet.commit()
}

function writeDictionarySheet(workbook: ExcelJS.stream.xlsx.WorkbookWriter): void {
  const sheet = workbook.addWorksheet('คำอธิบายคอลัมน์', { views: [{ state: 'frozen', ySplit: 1 }] })
  sheet.columns = [{ width: 26 }, { width: 52 }, { width: 46 }, { width: 70 }]

  const header = sheet.addRow(['คอลัมน์', 'ความหมาย', 'ค่าที่เป็นไปได้ / หน่วย', 'หมายเหตุ'])
  header.font = { bold: true }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF6' } }
  header.commit()

  for (const entry of DICTIONARY) {
    const row = sheet.addRow(entry)
    row.getCell(1).font = { bold: true }
    for (let column = 2; column <= 4; column += 1) {
      row.getCell(column).alignment = { wrapText: true, vertical: 'top' }
    }
    row.commit()
  }
  sheet.commit()
}

function xlsxResponse(
  connection: DuckDBConnection,
  selection: Selection,
  total: number,
  filename: string,
  signal: AbortSignal,
): Response {
  const pass = new PassThrough()
  signal.addEventListener('abort', () => pass.destroy())

  void (async () => {
    try {
      const [meta, summary] = await Promise.all([readMeta(), loadSummary(connection, selection)])
      const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        stream: pass,
        useStyles: true,
        useSharedStrings: true,
      })
      workbook.creator = 'แดชบอร์ดยอดขายซูเปอร์มาร์เก็ต'
      workbook.created = new Date()

      writeSummarySheet(workbook, { selection, summary, meta, exported: total })
      await writeDataSheet(workbook, connection, selection)
      writeDictionarySheet(workbook)
      await workbook.commit()
    } catch (error) {
      console.error('xlsx export failed', error)
      pass.destroy(error instanceof Error ? error : new Error(String(error)))
    } finally {
      connection.disconnectSync()
    }
  })()

  return new Response(Readable.toWeb(pass) as ReadableStream<Uint8Array>, {
    headers: downloadHeaders(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename,
    ),
  })
}

export async function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') as ExportFormat | null
    if (format === null || !MAX_EXPORT_FORMATS.includes(format)) {
      throw new HttpError(400, `format ต้องเป็น ${MAX_EXPORT_FORMATS.join(' หรือ ')}`)
    }

    const selection = parseSelection(searchParams)
    const connection = await openConnection()

    let total: number
    try {
      const reader = await connection.runAndReadAll(
        `SELECT count(*)::INTEGER AS total FROM records ${selection.where}`,
        selection.params,
      )
      total = Number(reader.getRowObjectsJson()[0].total)
    } catch (error) {
      connection.disconnectSync()
      throw error
    }

    if (total === 0) {
      connection.disconnectSync()
      throw new HttpError(400, 'ไม่มีแถวตรงกับเงื่อนไขให้ส่งออก')
    }

    const filename = `supermarket-filtered-${total}.${format}`
    // connection จะถูกปิดเองเมื่อ stream จบหรือถูกยกเลิก
    return format === 'csv'
      ? csvResponse(connection, selection, filename)
      : xlsxResponse(connection, selection, total, filename, request.signal)
  })
}
