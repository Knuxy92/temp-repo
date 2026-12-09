// เทียบผล /api/* กับตรรกะกรองฝั่ง client (src/lib/filters.ts) บนข้อมูลชุดเดียวกัน
// รัน: node scripts/verify-api-parity.mjs
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const server = await createServer({
  root: ROOT,
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, entries: [] },
  server: { middlewareMode: true },
})

let failures = 0
const fail = (name, message) => {
  failures += 1
  console.log(`  FAIL ${name}: ${message}`)
}

const toFilters = (params) => {
  const sp = new URLSearchParams(params)
  return {
    search: sp.get('q') ?? '',
    branches: sp.getAll('branch'),
    cities: sp.getAll('city'),
    productLines: sp.getAll('productLine'),
    payments: sp.getAll('payment'),
    customerTypes: sp.getAll('customerType'),
    flaggedOnly: sp.get('flagged') === '1',
    minTotal: sp.get('minTotal') === null ? null : Number(sp.get('minTotal')),
    maxTotal: sp.get('maxTotal') === null ? null : Number(sp.get('maxTotal')),
  }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const near = (a, b) => {
  if (a === null || b === null) return a === b
  return Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-9)
}
const byName = (list) => [...list].sort((x, y) => x.name.localeCompare(y.name))

const CASES = [
  { name: 'ไม่กรอง', params: '' },
  { name: 'ค้นหา "อาหาร"', params: 'q=อาหาร' },
  { name: 'หมวด Food and beverages', params: 'productLine=Food+and+beverages' },
  {
    name: 'สาขา A + เงินสด',
    params: 'branch=A&payment=Cash&productLine=Food+and+beverages',
  },
  { name: 'ช่วงยอดขาย 300 ถึง 800', params: 'minTotal=300&maxTotal=800' },
  { name: 'สมาชิก + ค้นหา Yangon', params: 'customerType=Member&q=Yangon' },
  { name: 'ติดธงคุณภาพ', params: 'flagged=1' },
  { name: 'ค้นหาเลขที่ใบเสร็จ 765', params: 'q=765' },
  {
    name: 'ค้นหาคำแปลไทย "เครื่องดื่ม" + หมวด',
    params: 'q=เครื่องดื่ม&productLine=Food+and+beverages',
  },
  { name: 'ไม่มีผลลัพธ์', params: 'q=zzzzzz' },
]

const STATS_KEYS = ['productLines', 'branches', 'payments']

async function checkCase(filtersLib, recordsApi, summaryApi, records, testCase) {
  console.log(`- ${testCase.name}`)
  const expected = filtersLib.applyFilters(records, toFilters(testCase.params))
  const expectedSummary = filtersLib.summarize(expected)
  const expectedStats = filtersLib.buildExplorerStats(expected)

  const summaryRes = await summaryApi.GET(
    new Request(`http://x/api/summary?${testCase.params}`),
  )
  const got = await summaryRes.json()
  if (summaryRes.status !== 200) {
    fail('summary', `status ${summaryRes.status} ${JSON.stringify(got)}`)
    return
  }

  if (got.total !== expected.length) fail('total', `${got.total} != ${expected.length}`)
  for (const key of Object.keys(expectedSummary)) {
    const ok =
      typeof expectedSummary[key] === 'number' || expectedSummary[key] === null
        ? near(got.summary[key], expectedSummary[key])
        : same(got.summary[key], expectedSummary[key])
    if (!ok) fail(`summary.${key}`, `${got.summary[key]} != ${expectedSummary[key]}`)
  }
  for (const key of STATS_KEYS) {
    if (!same(byName(got.stats[key]), byName(expectedStats[key]))) {
      fail(
        `stats.${key}`,
        `${JSON.stringify(byName(got.stats[key])).slice(0, 160)} != ${JSON.stringify(byName(expectedStats[key])).slice(0, 160)}`,
      )
    }
  }

  for (const [page, pageSize] of [
    [0, 100],
    [1, 200],
  ]) {
    const res = await recordsApi.GET(
      new Request(
        `http://x/api/records?${testCase.params}${testCase.params ? '&' : ''}page=${page}&pageSize=${pageSize}`,
      ),
    )
    const body = await res.json()
    const slice = expected.slice(page * pageSize, page * pageSize + pageSize)
    if (body.total !== expected.length)
      fail(`records total p${page}`, `${body.total} != ${expected.length}`)
    if (!same(body.rows, slice)) {
      const at = slice.findIndex((row, index) => !same(row, body.rows[index]))
      fail(
        `records rows p${page}`,
        `len ${body.rows.length} vs ${slice.length}, first diff at ${at}`,
      )
    }
  }
  console.log(`  total ${got.total.toLocaleString('en-US')}`)
}

async function checkRejections(recordsApi) {
  for (const [label, query, status] of [
    ['pageSize ผิด', 'pageSize=7', 400],
    ['ยอดขายติดลบ', 'minTotal=-5', 400],
    ['page ติดลบ', 'page=-1', 400],
  ]) {
    const res = await recordsApi.GET(new Request(`http://x/api/records?${query}`))
    console.log(`- ${label}: ${res.status}`)
    if (res.status !== status) fail(label, `expected ${status}`)
  }
}

async function checkInjection(summaryApi) {
  const params = new URLSearchParams({ q: "x' OR 1=1 --", branch: "A') OR ('1'='1" })
  const res = await summaryApi.GET(new Request(`http://x/api/summary?${params}`))
  const body = await res.json()
  console.log(`- SQL injection ลองแทรก: status ${res.status}, total ${body.total}`)
  if (res.status !== 200 || body.total !== 0) fail('injection', 'ควรได้ 200 และ total 0')
}

try {
  const filtersLib = await server.ssrLoadModule('/src/lib/filters.ts')
  const recordsApi = await server.ssrLoadModule('/api/records.ts')
  const summaryApi = await server.ssrLoadModule('/api/summary.ts')

  const payload = JSON.parse(readFileSync(path.join(ROOT, 'public/data/records.json'), 'utf8'))
  const records = filtersLib.toRecords(payload)

  for (const testCase of CASES) {
    await checkCase(filtersLib, recordsApi, summaryApi, records, testCase)
  }
  await checkRejections(recordsApi)
  await checkInjection(summaryApi)
} finally {
  await server.close()
}

console.log(failures === 0 ? '\nPARITY OK' : `\n${failures} FAILURE(S)`)
process.exit(failures === 0 ? 0 : 1)
