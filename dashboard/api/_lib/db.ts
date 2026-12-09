import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DuckDBInstance, type DuckDBConnection } from '@duckdb/node-api'
import {
  BRANCH_LABELS,
  CITY_LABELS,
  CUSTOMER_TYPE_LABELS,
  GENDER_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from '../../src/lib/config.js'

const here = path.dirname(fileURLToPath(import.meta.url))

export function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`
}

export function dataDir(): string {
  // บน Vercel ไฟล์จาก includeFiles อยู่ใต้ process.cwd() ส่วนตอนรันในเครื่องอยู่ที่โฟลเดอร์ dashboard
  const candidates = [
    path.join(process.cwd(), 'data'),
    path.resolve(here, '../../data'),
    path.resolve(here, '../data'),
  ]
  const found = candidates.find((dir) => existsSync(path.join(dir, 'records.parquet')))
  if (found === undefined) {
    throw new Error(`ไม่พบ records.parquet ใน ${candidates.join(' หรือ ')}`)
  }
  return found
}

function labelCase(column: string, labels: Record<string, string>): string {
  const cases = Object.entries(labels)
    .map(([key, label]) => `WHEN ${column} = ${sqlString(key)} THEN ${sqlString(label)}`)
    .join(' ')
  return `CASE ${cases} ELSE ${column} END`
}

// ข้อความสำหรับช่องค้นหา ต้องตรงกับ haystack ฝั่ง client ใน src/lib/filters.ts
const SEARCH_TEXT = `lower(concat_ws(' ',
  invoice_id,
  branch,
  ${labelCase('branch', BRANCH_LABELS)},
  city,
  ${labelCase('city', CITY_LABELS)},
  customer_type,
  ${labelCase('customer_type', CUSTOMER_TYPE_LABELS)},
  gender,
  ${labelCase('gender', GENDER_LABELS)},
  product_line,
  ${labelCase('product_line', PRODUCT_LINE_LABELS)},
  payment,
  ${labelCase('payment', PAYMENT_LABELS)}
))`

async function createInstance(): Promise<DuckDBInstance> {
  const instance = await DuckDBInstance.create(':memory:', {
    threads: '2',
    autoinstall_known_extensions: 'false',
    autoload_known_extensions: 'false',
  })
  const connection = await instance.connect()
  try {
    // ระบบไฟล์ของ Vercel เขียนได้เฉพาะ /tmp
    const scratch = path.join(tmpdir(), 'duckdb')
    await connection.run(`SET temp_directory = ${sqlString(scratch)}`)
    await connection.run(`SET home_directory = ${sqlString(tmpdir())}`)

    const parquet = path.join(dataDir(), 'records.parquet')
    await connection.run(
      `CREATE TABLE records AS SELECT *, ${SEARCH_TEXT} AS search_text FROM read_parquet(${sqlString(parquet)}) ORDER BY date, time, invoice_id`,
    )
  } finally {
    connection.disconnectSync()
  }
  return instance
}

let instancePromise: Promise<DuckDBInstance> | null = null

// โหลดตารางครั้งเดียวต่อ instance ของฟังก์ชัน (cold start) แล้วใช้ซ้ำทุก request
export function getInstance(): Promise<DuckDBInstance> {
  instancePromise ??= createInstance().catch((error: unknown) => {
    instancePromise = null
    throw error
  })
  return instancePromise
}

export async function openConnection(): Promise<DuckDBConnection> {
  const instance = await getInstance()
  return instance.connect()
}

export async function withConnection<T>(work: (connection: DuckDBConnection) => Promise<T>): Promise<T> {
  const connection = await openConnection()
  try {
    return await work(connection)
  } finally {
    connection.disconnectSync()
  }
}
