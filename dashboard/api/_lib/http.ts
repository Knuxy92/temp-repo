export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const CACHE_CONTROL = 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400'

export function jsonResponse(body: unknown, init: { cache?: boolean } = {}): Response {
  const headers = new Headers({ 'Content-Type': 'application/json; charset=utf-8' })
  if (init.cache) headers.set('Cache-Control', CACHE_CONTROL)
  return new Response(JSON.stringify(body), { status: 200, headers })
}

export async function handle(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof HttpError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: error.status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      })
    }
    console.error('api error', error)
    return new Response(JSON.stringify({ error: 'เซิร์ฟเวอร์ประมวลผลไม่สำเร็จ' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}
