import express from 'express'
import compression from 'compression'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createNpcHandler, npcConfigured } from './npc.js'
import { createReportHandler, reportConfigured } from './report.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_DIST = path.resolve(__dirname, '..', 'dist')

const WINDOW_MS = 60_000
const NPC_LIMIT = 30
const REPORT_LIMIT = 5

function createRateLimiter(limit) {
  const hits = new Map()

  return {
    middleware(req, res, next) {
      const key = req.ip || req.socket.remoteAddress || 'unknown'
      const now = Date.now()
      const entry = hits.get(key)

      if (!entry || now - entry.start > WINDOW_MS) {
        hits.set(key, { start: now, count: 1 })
        next()
        return
      }

      entry.count += 1
      if (entry.count > limit) {
        res.status(429).json({ error: 'rate_limited' })
        return
      }
      next()
    },
    sweep() {
      const now = Date.now()
      for (const [key, entry] of hits) {
        if (now - entry.start > WINDOW_MS * 2) hits.delete(key)
      }
    }
  }
}

export function createApp({ distDir = DEFAULT_DIST } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '8kb' }))

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    next()
  })

  app.use(compression())

  const npcLimiter = createRateLimiter(NPC_LIMIT)
  const reportLimiter = createRateLimiter(REPORT_LIMIT)

  const cleaner = setInterval(() => {
    npcLimiter.sweep()
    reportLimiter.sweep()
  }, WINDOW_MS * 2)
  cleaner.unref()

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      npc: npcConfigured() ? 'configured' : 'fallback',
      report: reportConfigured() ? 'configured' : 'fallback'
    })
  })

  app.post('/api/npc', npcLimiter.middleware, createNpcHandler())
  app.post('/api/report', reportLimiter.middleware, createReportHandler())

  app.use(
    express.static(distDir, {
      index: false,
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (
          filePath.endsWith('index.html') ||
          filePath.endsWith('sw.js') ||
          filePath.endsWith('manifest.json')
        ) {
          res.setHeader('Cache-Control', 'no-cache')
        }
      }
    })
  )

  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    // 缺失的静态文件不能回退成 index.html，否则 Service Worker 会把 HTML 缓存成脚本/音频。
    if (req.path !== '/index.html' && path.extname(req.path)) {
      res.status(404).type('text/plain').send('Not Found')
      return
    }
    res.sendFile(path.join(distDir, 'index.html'), (error) => {
      if (error) {
        res.status(503).type('text/plain').send('前端尚未构建：请先运行 npm run build。')
      }
    })
  })

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      next(error)
      return
    }
    if (req.path.startsWith('/api/')) {
      if (error.type === 'entity.parse.failed') {
        res.status(400).json({ error: 'invalid_json' })
        return
      }
      if (error.type === 'entity.too.large') {
        res.status(413).json({ error: 'payload_too_large' })
        return
      }
    }
    next(error)
  })

  return app
}
