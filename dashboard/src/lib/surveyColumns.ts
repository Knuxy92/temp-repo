import type { TableColumn } from '@/components/VirtualTable'
import {
  BRANCH_LABELS,
  CITY_LABELS,
  CUSTOMER_TYPE_LABELS,
  GENDER_LABELS,
  PAYMENT_LABELS,
  PRODUCT_LINE_LABELS,
} from '@/lib/config'
import { formatNumber } from '@/lib/format'
import type { SaleRecord } from '@/lib/schema'

export type SaleColumnKey =
  | 'invoiceId'
  | 'branch'
  | 'city'
  | 'customerType'
  | 'gender'
  | 'productLine'
  | 'unitPrice'
  | 'quantity'
  | 'tax'
  | 'total'
  | 'date'
  | 'time'
  | 'payment'
  | 'cogs'
  | 'grossIncome'
  | 'rating'
  | 'issueFlag'
  | 'issueCount'

const COLUMN_CATALOG: Record<SaleColumnKey, TableColumn<SaleRecord>> = {
  invoiceId: {
    key: 'invoiceId',
    label: 'เลขที่ใบเสร็จ',
    width: '148px',
    sortValue: (row) => row.invoiceId,
    render: (row) => row.invoiceId,
  },
  branch: {
    key: 'branch',
    label: 'สาขา',
    width: '104px',
    sortValue: (row) => row.branch,
    render: (row) => BRANCH_LABELS[row.branch] ?? row.branch,
  },
  city: {
    key: 'city',
    label: 'เมือง',
    width: '124px',
    sortValue: (row) => CITY_LABELS[row.city] ?? row.city,
    render: (row) => CITY_LABELS[row.city] ?? row.city,
  },
  customerType: {
    key: 'customerType',
    label: 'ประเภทลูกค้า',
    width: '132px',
    sortValue: (row) => CUSTOMER_TYPE_LABELS[row.customerType] ?? row.customerType,
    render: (row) => CUSTOMER_TYPE_LABELS[row.customerType] ?? row.customerType,
  },
  gender: {
    key: 'gender',
    label: 'เพศ',
    width: '92px',
    sortValue: (row) => GENDER_LABELS[row.gender] ?? row.gender,
    render: (row) => GENDER_LABELS[row.gender] ?? row.gender,
  },
  productLine: {
    key: 'productLine',
    label: 'หมวดสินค้า',
    width: '190px',
    sortValue: (row) => PRODUCT_LINE_LABELS[row.productLine] ?? row.productLine,
    render: (row) => PRODUCT_LINE_LABELS[row.productLine] ?? row.productLine,
  },
  unitPrice: {
    key: 'unitPrice',
    label: 'ราคาต่อหน่วย',
    width: '132px',
    align: 'right',
    sortValue: (row) => row.unitPrice,
    render: (row) => formatNumber(row.unitPrice, 2),
  },
  quantity: {
    key: 'quantity',
    label: 'จำนวนชิ้น',
    width: '112px',
    align: 'right',
    sortValue: (row) => row.quantity,
    render: (row) => formatNumber(row.quantity),
  },
  tax: {
    key: 'tax',
    label: 'ภาษี 5%',
    width: '116px',
    align: 'right',
    sortValue: (row) => row.tax,
    render: (row) => formatNumber(row.tax, 2),
  },
  total: {
    key: 'total',
    label: 'ยอดรวม',
    width: '128px',
    align: 'right',
    sortValue: (row) => row.total,
    render: (row) => formatNumber(row.total, 2),
  },
  date: {
    key: 'date',
    label: 'วันที่',
    width: '116px',
    sortValue: (row) => row.date,
    render: (row) => row.date,
  },
  time: {
    key: 'time',
    label: 'เวลา',
    width: '88px',
    align: 'right',
    sortValue: (row) => row.time,
    render: (row) => row.time,
  },
  payment: {
    key: 'payment',
    label: 'วิธีชำระเงิน',
    width: '136px',
    sortValue: (row) => PAYMENT_LABELS[row.payment] ?? row.payment,
    render: (row) => PAYMENT_LABELS[row.payment] ?? row.payment,
  },
  cogs: {
    key: 'cogs',
    label: 'ต้นทุนสินค้า',
    width: '132px',
    align: 'right',
    sortValue: (row) => row.cogs,
    render: (row) => formatNumber(row.cogs, 2),
  },
  grossIncome: {
    key: 'grossIncome',
    label: 'กำไรขั้นต้น',
    width: '132px',
    align: 'right',
    sortValue: (row) => row.grossIncome,
    render: (row) => formatNumber(row.grossIncome, 2),
  },
  rating: {
    key: 'rating',
    label: 'คะแนนความพึงพอใจ',
    width: '152px',
    align: 'right',
    sortValue: (row) => row.rating,
    render: (row) => formatNumber(row.rating, 1),
  },
  issueFlag: {
    key: 'issueFlag',
    label: 'ติดธงคุณภาพ',
    width: '126px',
    sortValue: (row) => row.issueFlag,
    render: (row) => (row.issueFlag ? 'ติดธง' : 'ไม่ติด'),
  },
  issueCount: {
    key: 'issueCount',
    label: 'จำนวนธง',
    width: '110px',
    align: 'right',
    sortValue: (row) => row.issueCount,
    render: (row) => formatNumber(row.issueCount),
  },
}

export function buildSurveyColumns(keys: SaleColumnKey[]): TableColumn<SaleRecord>[] {
  return keys.map((key) => COLUMN_CATALOG[key])
}
