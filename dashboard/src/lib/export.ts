import { toPng } from 'html-to-image'

const SCRIPT_CACHE = new Map<string, Promise<void>>()

function loadScript(src: string): Promise<void> {
  const cached = SCRIPT_CACHE.get(src)
  if (cached) return cached

  const promise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`)
    if (existing?.dataset.loaded === 'true') {
      resolve()
      return
    }

    const script = existing ?? document.createElement('script')
    script.src = src
    script.async = true
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true'
      resolve()
    })
    script.addEventListener('error', () => {
      SCRIPT_CACHE.delete(src)
      reject(new Error(`โหลดสคริปต์ไม่สำเร็จ: ${src}`))
    })
    if (!existing) document.head.append(script)
  })

  SCRIPT_CACHE.set(src, promise)
  return promise
}

interface JsPdfApi {
  jsPDF: new (options: { orientation: 'landscape' | 'portrait' }) => JsPdfDoc
}

interface JsPdfDoc {
  internal: { pageSize: { getWidth: () => number; getHeight: () => number } }
  setFont: (family: string, style: string) => void
  setFontSize: (size: number) => void
  setFillColor: (r: number, g: number, b: number) => void
  setTextColor: (r: number, g: number, b: number) => void
  setDrawColor: (r: number, g: number, b: number) => void
  setLineWidth: (width: number) => void
  rect: (x: number, y: number, w: number, h: number, style: string) => void
  line: (x1: number, y1: number, x2: number, y2: number) => void
  addImage: (data: string, format: string, x: number, y: number, w: number, h: number) => void
  text: (text: string, x: number, y: number) => void
  addPage: () => void
  save: (filename: string) => void
}

export interface ChartImage {
  title: string
  dataUrl: string
  width: number
  height: number
  /** ตำแหน่ง y (px ของ element) ที่ตัดหน้าได้โดยไม่ผ่ากลางกราฟ */
  breaks?: number[]
  /** สีพื้นตอนแคป ใช้เทพื้นหน้า PDF ให้เต็มทั้งแผ่น */
  background?: [number, number, number]
}

const BLOCK_SELECTOR = '[data-chart], [data-block]'

function toRgb(color: string): [number, number, number] {
  const canvas = document.createElement('canvas')
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext('2d')
  if (!context) return [255, 255, 255]

  context.fillStyle = '#ffffff'
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

// หาช่องว่างระหว่างบล็อก (กราฟ/KPI) เพื่อใช้เป็นจุดตัดหน้า
// รวมช่วงที่ซ้อนกันก่อน เพราะกราฟสองคอลัมน์ในแถวเดียวกันสูงไม่เท่ากัน
function findBreaks(element: HTMLElement, height: number): number[] {
  const top = element.getBoundingClientRect().top
  const ranges = [...element.querySelectorAll<HTMLElement>(BLOCK_SELECTOR)]
    .map((node) => {
      const rect = node.getBoundingClientRect()
      return [rect.top - top, rect.bottom - top] as const
    })
    .filter(([start, end]) => end > start)
    .sort((a, b) => a[0] - b[0])

  const breaks: number[] = []
  let reach = Number.NEGATIVE_INFINITY
  for (const [start, end] of ranges) {
    if (Number.isFinite(reach) && start > reach) breaks.push((reach + start) / 2)
    reach = Math.max(reach, end)
  }

  return breaks.filter((y) => y > 0 && y < height)
}

export async function captureElement(element: HTMLElement): Promise<Omit<ChartImage, 'title'>> {
  const width = Math.max(1, element.scrollWidth || element.clientWidth)
  const height = Math.max(1, element.scrollHeight || element.clientHeight)

  const elementBackground = getComputedStyle(element).backgroundColor
  const bodyBackground = getComputedStyle(document.body).backgroundColor
  const background =
    elementBackground && elementBackground !== 'rgba(0, 0, 0, 0)'
      ? elementBackground
      : bodyBackground

  const breaks = findBreaks(element, height)

  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    backgroundColor: background,
    width,
    height,
    style: { margin: '0', transform: 'none', width: `${width}px`, height: `${height}px` },
  })

  return { dataUrl, width, height, breaks, background: toRgb(background) }
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('โหลดภาพหน้าไม่สำเร็จ'))
    image.src = dataUrl
  })
}

// แบ่งความสูงของภาพเป็นหน้า ๆ โดยเลือกจุดตัดที่ไกลสุดที่ยังพอดีหน้า
function planSlices(totalHeight: number, maxSlice: number, breaks: number[]): [number, number][] {
  const slices: [number, number][] = []
  let start = 0

  while (start < totalHeight - 0.5) {
    const limit = start + maxSlice
    let end = totalHeight

    if (limit < totalHeight) {
      const fitting = breaks.filter((y) => y > start + 1 && y <= limit)
      end = fitting.length > 0 ? Math.max(...fitting) : limit
    }

    slices.push([start, end])
    start = end
  }

  return slices
}

export async function exportOverviewPdf(
  filename: string,
  page: ChartImage,
): Promise<void> {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')

  const jspdf = (window as unknown as { jspdf?: JsPdfApi }).jspdf
  if (!jspdf) throw new Error('ไม่พบไลบรารี jsPDF')

  const doc = new jspdf.jsPDF({ orientation: 'landscape' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  const margin = 8
  const contentWidth = pageWidth - margin * 2
  const contentHeight = pageHeight - margin * 2

  const image = await loadImage(page.dataUrl)
  // ภาพแคปที่ pixelRatio 2 มีพิกเซลจริงมากกว่าขนาด CSS ต้องแปลงพิกัดก่อนตัด
  const ratio = image.naturalWidth / page.width
  const mmPerPx = contentWidth / page.width
  // ยอมย่อได้ถึง MIN_FIT เท่าของความกว้างเต็ม เพื่อให้จับหลายแถวลงหน้าเดียวและเต็มหน้ามากขึ้น
  const MIN_FIT = 0.88
  const slices = planSlices(page.height, contentHeight / (mmPerPx * MIN_FIT), page.breaks ?? [])

  slices.forEach(([from, to], index) => {
    if (index > 0) doc.addPage()

    if (page.background) {
      doc.setFillColor(...page.background)
      doc.rect(0, 0, pageWidth, pageHeight, 'F')
    }

    const sourceY = Math.round(from * ratio)
    const sourceHeight = Math.max(1, Math.min(image.naturalHeight - sourceY, Math.round((to - from) * ratio)))

    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = sourceHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('ไม่สามารถตัดภาพหน้า')

    context.drawImage(
      image,
      0,
      sourceY,
      image.naturalWidth,
      sourceHeight,
      0,
      0,
      image.naturalWidth,
      sourceHeight,
    )

    const slicePx = sourceHeight / ratio
    const drawScale = Math.min(mmPerPx, contentHeight / slicePx)
    const drawWidth = page.width * drawScale
    const drawHeight = slicePx * drawScale
    doc.addImage(
      canvas.toDataURL('image/jpeg', 0.92),
      'JPEG',
      (pageWidth - drawWidth) / 2,
      margin,
      drawWidth,
      drawHeight,
    )
  })

  doc.save(filename)
}
