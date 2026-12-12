import type { IncomingHttpHeaders } from 'node:http'
import { Readable } from 'node:stream'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import type { Plugin } from 'vite'

function toHeaders(source: IncomingHttpHeaders): Headers {
  const headers = new Headers()
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) continue
    headers.set(key, Array.isArray(value) ? value.join(', ') : value)
  }
  return headers
}

/**
 * ตอน dev: ให้ vite เสิร์ฟ /api/<ชื่อ> จากไฟล์ api/<ชื่อ>.ts ด้วย handler มาตรฐาน (Request -> Response)
 * ตัวเดียวกับที่ Vercel รันจริง จึงไม่ต้องใช้ `vercel dev`
 */
export function apiDevPlugin(): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const match = /^\/api\/([a-z][a-z-]*)$/.exec(url.pathname)
        if (match === null) {
          next()
          return
        }

        try {
          const module = await server.ssrLoadModule(`/api/${match[1]}.ts`)
          const handler = module[req.method ?? 'GET']
          if (typeof handler !== 'function') {
            res.statusCode = 405
            res.end('Method Not Allowed')
            return
          }

          const controller = new AbortController()
          res.on('close', () => controller.abort())

          const request = new Request(new URL(url.pathname + url.search, `http://${req.headers.host ?? 'localhost'}`), {
            method: req.method,
            headers: toHeaders(req.headers),
            signal: controller.signal,
          })
          const response = (await handler(request)) as Response

          res.statusCode = response.status
          response.headers.forEach((value, key) => res.setHeader(key, value))
          if (response.body === null) {
            res.end()
            return
          }
          Readable.fromWeb(response.body as unknown as NodeReadableStream<Uint8Array>)
            .on('error', () => res.destroy())
            .pipe(res)
        } catch (error) {
          if (error instanceof Error) server.ssrFixStacktrace(error)
          console.error('[dev-api]', error)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }))
        }
      })
    },
  }
}
