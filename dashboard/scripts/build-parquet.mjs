// สร้าง data/records.parquet (และ data/meta.json) จาก public/data/records.json
// ให้ฟังก์ชัน /api/* ของ Vercel อ่านผ่าน DuckDB
// รัน: node scripts/build-parquet.mjs   (ต้องรัน prepare-data ก่อน ถ้าต้องการข้อมูลใหม่)
import { copyFileSync, createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DuckDBInstance } from '@duckdb/node-api'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = path.join(ROOT, 'public', 'data', 'records.json')
const META = path.join(ROOT, 'public', 'data', 'meta.json')
const OUT_DIR = path.join(ROOT, 'data')
const OUT_PARQUET = path.join(OUT_DIR, 'records.parquet')

if (!existsSync(SOURCE)) {
  console.error(`build-parquet: ไม่พบ ${path.relative(ROOT, SOURCE)} ให้รัน scripts/run-prepare-data.py ก่อน`)
  process.exit(1)
}

// ข้ามถ้า parquet ใหม่กว่าข้อมูลต้นทางอยู่แล้ว (ใช้ --force เพื่อบังคับสร้างใหม่)
if (!process.argv.includes('--force') && existsSync(OUT_PARQUET) && existsSync(path.join(OUT_DIR, 'meta.json'))) {
  if (statSync(OUT_PARQUET).mtimeMs >= statSync(SOURCE).mtimeMs) {
    console.log('build-parquet: records.parquet เป็นปัจจุบันแล้ว ข้าม')
    process.exit(0)
  }
}

const payload = JSON.parse(readFileSync(SOURCE, 'utf8'))
const { branch, city, customerType, gender, productLine, payment } = payload.dictionary

// ลำดับคอลัมน์ต้องตรงกับ SaleRow ใน src/lib/schema.ts
const ndjson = path.join(tmpdir(), `records-${process.pid}.ndjson`)
await new Promise((resolve, reject) => {
  const out = createWriteStream(ndjson)
  out.on('error', reject)
  out.on('finish', resolve)
  for (const row of payload.rows) {
    out.write(
      `${JSON.stringify({
        invoice_id: row[0],
        branch: branch[row[1]] ?? '',
        city: city[row[2]] ?? '',
        customer_type: customerType[row[3]] ?? '',
        gender: gender[row[4]] ?? '',
        product_line: productLine[row[5]] ?? '',
        unit_price: row[6],
        quantity: row[7],
        tax: row[8],
        total: row[9],
        date: row[10],
        time: row[11],
        payment: payment[row[12]] ?? '',
        cogs: row[13],
        gross_margin: row[14],
        gross_income: row[15],
        rating: row[16],
        issue_flag: row[17] === 1,
        issue_count: row[18],
      })}\n`,
    )
  }
  out.end()
})

mkdirSync(OUT_DIR, { recursive: true })
rmSync(OUT_PARQUET, { force: true })

const instance = await DuckDBInstance.create(':memory:')
const connection = await instance.connect()
try {
  await connection.run(`
    COPY (
      SELECT * FROM read_json(
        '${ndjson.replaceAll("'", "''")}',
        format = 'newline_delimited',
        columns = {
          invoice_id: 'VARCHAR', branch: 'VARCHAR', city: 'VARCHAR',
          customer_type: 'VARCHAR', gender: 'VARCHAR', product_line: 'VARCHAR',
          unit_price: 'DOUBLE', quantity: 'INTEGER', tax: 'DOUBLE', total: 'DOUBLE',
          date: 'VARCHAR', time: 'VARCHAR', payment: 'VARCHAR', cogs: 'DOUBLE',
          gross_margin: 'DOUBLE', gross_income: 'DOUBLE', rating: 'DOUBLE',
          issue_flag: 'BOOLEAN', issue_count: 'INTEGER'
        }
      ) ORDER BY date, time, invoice_id
    ) TO '${OUT_PARQUET.replaceAll("'", "''")}' (FORMAT parquet, COMPRESSION zstd, ROW_GROUP_SIZE 50000)
  `)

  const check = await connection.runAndReadAll(
    `SELECT count(*)::INTEGER AS n FROM read_parquet('${OUT_PARQUET.replaceAll("'", "''")}')`,
  )
  const written = check.getRowObjectsJson()[0].n
  if (written !== payload.rows.length) {
    throw new Error(`จำนวนแถวไม่ตรง: json ${payload.rows.length} แต่ parquet ${written}`)
  }
  console.log(`build-parquet: ${written.toLocaleString('en-US')} แถว -> ${path.relative(ROOT, OUT_PARQUET)} (${statSync(OUT_PARQUET).size.toLocaleString('en-US')} bytes)`)
} finally {
  connection.disconnectSync()
  instance.closeSync()
  rmSync(ndjson, { force: true })
}

if (existsSync(META)) copyFileSync(META, path.join(OUT_DIR, 'meta.json'))
