export const APP_NAME = 'แดชบอร์ดยอดขายซูเปอร์มาร์เก็ต'
export const APP_SUBTITLE = 'วิเคราะห์ยอดขายและพฤติกรรมลูกค้าจากใบเสร็จ'
export const BRAND_LABEL = 'Supermarket Sales'

export const DEMO_CREDENTIALS = {
  username: 'demo',
  password: 'dashboard123',
} as const

export const SESSION_STORAGE_KEY = 'supermarket-dashboard.session'
export const EXPLORER_VIEW_KEY = 'supermarket-dashboard.explorerView'
export const SIDEBAR_HIDDEN_KEY = 'supermarket-dashboard.sidebarHidden'
export const SUMMARY_COLLAPSED_KEY = 'supermarket-dashboard.summaryCollapsed'

export const FILTER_DEBOUNCE_MS = 250
export const LOGIN_DELAY_MS = 500

export const OVERVIEW_ENDPOINT = '/data/overview.json'
export const META_ENDPOINT = '/data/meta.json'
export const RAW_CSV_NAME = 'supermarket_sales_clean.csv'
export const MONEY_UNIT = 'หน่วยเงินตามต้นทาง'

export const ROW_HEIGHT = 42
export const TABLE_OVERSCAN = 12

export const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const

export const BRANCH_ORDER = ['A', 'B', 'C'] as const

export const BRANCH_LABELS: Record<string, string> = {
  A: 'สาขา A',
  B: 'สาขา B',
  C: 'สาขา C',
}

export const CITY_ORDER = ['Yangon', 'Mandalay', 'Naypyitaw'] as const

export const CITY_LABELS: Record<string, string> = {
  Yangon: 'ย่างกุ้ง',
  Mandalay: 'มัณฑะเลย์',
  Naypyitaw: 'เนปยีดอ',
}

export const CUSTOMER_TYPE_ORDER = ['Member', 'Normal'] as const

export const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  Member: 'สมาชิก',
  Normal: 'ทั่วไป',
}

export const GENDER_ORDER = ['Female', 'Male'] as const

export const GENDER_LABELS: Record<string, string> = {
  Female: 'หญิง',
  Male: 'ชาย',
}

export const PRODUCT_LINE_ORDER = [
  'Food and beverages',
  'Sports and travel',
  'Electronic accessories',
  'Fashion accessories',
  'Home and lifestyle',
  'Health and beauty',
] as const

export const PRODUCT_LINE_LABELS: Record<string, string> = {
  'Food and beverages': 'อาหารและเครื่องดื่ม',
  'Sports and travel': 'กีฬาและการท่องเที่ยว',
  'Electronic accessories': 'อุปกรณ์อิเล็กทรอนิกส์',
  'Fashion accessories': 'แฟชั่นและเครื่องประดับ',
  'Home and lifestyle': 'บ้านและไลฟ์สไตล์',
  'Health and beauty': 'สุขภาพและความงาม',
}

export const PAYMENT_ORDER = ['Cash', 'Credit card', 'Ewallet'] as const

export const PAYMENT_LABELS: Record<string, string> = {
  Cash: 'เงินสด',
  'Credit card': 'บัตรเครดิต',
  Ewallet: 'อีวอลเล็ต',
}

export const NAV_ITEMS = [
  { to: '/', label: 'ภาพรวมยอดขาย', end: true },
  { to: '/explorer', label: 'สำรวจรายใบเสร็จ', end: false },
] as const
