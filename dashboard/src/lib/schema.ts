export interface GroupStat {
  name: string
  key: string
  sum: number
  mean: number
  count: number
  /** สัดส่วนของยอดรวมทั้งชุด เป็นเปอร์เซ็นต์ */
  share: number
}

export interface HistogramBinPoint {
  label: string
  x0: number
  x1: number
  count: number
  pct: number
}

export interface SalesDistribution {
  count: number
  q1: number
  median: number
  q3: number
  iqr: number
  bins: HistogramBinPoint[]
}

export interface BoxGroupStat {
  group: string
  count: number
  min: number
  q1: number
  median: number
  q3: number
  max: number
  whiskerLow: number
  whiskerHigh: number
  outlierCount: number
  mean: number
}

export interface VariableBoxplot {
  variable: string
  label: string
  unit: string
  groups: BoxGroupStat[]
}

export interface CorrelationMatrix {
  fields: string[]
  values: (number | null)[][]
}

export interface QualityIssue {
  label: string
  dimension: string
  rows: number
}

export interface HourPoint {
  hour: number
  label: string
  sum: number
  count: number
  share: number
}

export interface OverviewData {
  kpis: {
    rowCount: number
    rawRowCount: number
    duplicateRemoved: number
    totalSales: number
    avgSales: number
    medianSales: number
    stdSales: number
    p95Sales: number
    totalQuantity: number
    avgQuantity: number
    avgRating: number
    medianRating: number
    productLineCount: number
    branchCount: number
    paymentCount: number
    flaggedRows: number
    outlierCells: number
    outlierRows: number
    dateFirst: string
    dateLast: string
    days: number
    months: number
    peakHour: number
    peakHourLabel: string
    peakHourTotal: number
    peakHourShare: number
    memberShare: number
  }
  productLine: GroupStat[]
  branch: GroupStat[]
  payment: GroupStat[]
  salesDistribution: SalesDistribution
  boxByProductLine: VariableBoxplot
  boxRatingByProductLine: VariableBoxplot
  hourly: HourPoint[]
  qualityIssues: QualityIssue[]
  correlation: CorrelationMatrix
}

export interface DatasetMeta {
  source: string
  rowCount: number
  csvBytes: number
  bytes: {
    overview: number
    records: number
  }
}

export interface SaleRecord {
  invoiceId: string
  branch: string
  city: string
  customerType: string
  gender: string
  productLine: string
  unitPrice: number
  quantity: number
  tax: number
  total: number
  date: string
  time: string
  payment: string
  cogs: number
  grossMargin: number
  grossIncome: number
  rating: number
  issueFlag: boolean
  issueCount: number
}

export type SaleRow = [
  invoiceId: string,
  branchIndex: number,
  cityIndex: number,
  customerTypeIndex: number,
  genderIndex: number,
  productLineIndex: number,
  unitPrice: number,
  quantity: number,
  tax: number,
  total: number,
  date: string,
  time: string,
  paymentIndex: number,
  cogs: number,
  grossMargin: number,
  grossIncome: number,
  rating: number,
  issueFlag: number,
  issueCount: number,
]

export interface RecordsPayload {
  dictionary: {
    branch: string[]
    city: string[]
    customerType: string[]
    gender: string[]
    productLine: string[]
    payment: string[]
  }
  rows: SaleRow[]
}
