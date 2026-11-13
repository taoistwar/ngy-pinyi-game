import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

let distDir

async function loadApp(env = {}, options = {}) {
  vi.resetModules()
  vi.unstubAllEnvs()
  vi.stubEnv('MODELSCOPE_API_KEY', '')
  vi.stubEnv('GITHUB_TOKEN', '')
  vi.stubEnv('GITHUB_REPO', '')
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  const { createApp } = await import('./app.js')
  return createApp({ distDir, ...options })
}

const NPC_CONTEXT = { questionId: 'ma_1', errorType: 'tone', hintLevel: 1, tone: 2 }
const REPORT = {
  reason: 'audio',
  mode: 1,
  questionId: 'm_a_2',
  label: 'má',
  base: 'ma',
  initial: 'm',
  final: 'a',
  tone: 2,
  audioFile: 'm_a_2.mp3',
  audioSource: 'file',
  rate: 1
}

beforeEach(async () => {
  distDir = await mkdtemp(path.join(tmpdir(), 'tone-app-'))
  await writeFile(path.join(distDir, 'index.html'), '<!doctype html><title>声调侦探</title>')
  await writeFile(path.join(distDir, 'app.css'), 'body { color: black; }')
})

afterEach(async () => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  await rm(distDir, { recursive: true, force: true })
})

describe('health and headers', () => {
  it('reports fallback mode without a key', async () => {
    const app = await loadApp()
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ ok: true, npc: 'fallback', report: 'fallback' })
  })

  it('reports configured mode with a key', async () => {
    const app = await loadApp({ MODELSCOPE_API_KEY: 'test-key' })
    const response = await request(app).get('/api/health')

    expect(response.body).toEqual({ ok: true, npc: 'configured', report: 'fallback' })
  })

  it('reports the issue tracker state', async () => {
    const app = await loadApp({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    const response = await request(app).get('/api/health')

    expect(response.body.report).toBe('configured')
  })

  it('sets baseline security headers and hides express', async () => {
    const app = await loadApp()
    const response = await request(app).get('/')

    expect(response.headers['x-powered-by']).toBeUndefined()
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['referrer-policy']).toBe('no-referrer')
  })
})

describe('npc route', () => {
  it('rejects invalid context before checking the key', async () => {
    const app = await loadApp()
    const response = await request(app).post('/api/npc').send({})

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_context' })
  })

  it('returns 503 when no key is configured', async () => {
    const app = await loadApp()
    const response = await request(app).post('/api/npc').send(NPC_CONTEXT)

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'npc_not_configured' })
  })

  it('rate limits the 31st request in a minute', async () => {
    const app = await loadApp()
    let last

    for (let index = 0; index < 30; index += 1) {
      last = await request(app).post('/api/npc').send(NPC_CONTEXT)
      expect(last.status).toBe(503)
    }

    const limited = await request(app).post('/api/npc').send(NPC_CONTEXT)
    expect(limited.status).toBe(429)
    expect(limited.body).toEqual({ error: 'rate_limited' })
  })
})

describe('report route', () => {
  it('rejects an invalid report before checking the configuration', async () => {
    const app = await loadApp()
    const response = await request(app).post('/api/report').send({})

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_report' })
  })

  it('returns 503 when the issue tracker is not configured', async () => {
    const app = await loadApp()
    const response = await request(app).post('/api/report').send(REPORT)

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'report_not_configured' })
  })

  it('rate limits the 6th report in a minute', async () => {
    const app = await loadApp()
    let last

    for (let index = 0; index < 5; index += 1) {
      last = await request(app).post('/api/report').send(REPORT)
      expect(last.status).toBe(503)
    }

    const limited = await request(app).post('/api/report').send(REPORT)
    expect(limited.status).toBe(429)
    expect(limited.body).toEqual({ error: 'rate_limited' })
  })
})

describe('api error handling', () => {
  it('returns json for malformed request bodies', async () => {
    const app = await loadApp()

    for (const url of ['/api/npc', '/api/report']) {
      const response = await request(app)
        .post(url)
        .set('Content-Type', 'application/json')
        .send('{"broken":')

      expect(response.status).toBe(400)
      expect(response.headers['content-type']).toContain('application/json')
      expect(response.body).toEqual({ error: 'invalid_json' })
    }
  })

  it('returns json when the body exceeds the size limit', async () => {
    const app = await loadApp()
    const huge = JSON.stringify({ padding: 'x'.repeat(9000) })

    for (const url of ['/api/npc', '/api/report']) {
      const response = await request(app)
        .post(url)
        .set('Content-Type', 'application/json')
        .send(huge)

      expect(response.status).toBe(413)
      expect(response.headers['content-type']).toContain('application/json')
      expect(response.body).toEqual({ error: 'payload_too_large' })
    }
  })
})

describe('compression', () => {
  it('gzips static responses when the client accepts gzip', async () => {
    const app = await loadApp()
    await writeFile(path.join(distDir, 'big.css'), 'a'.repeat(4096))
    const response = await request(app)
      .get('/big.css')
      .set('Accept-Encoding', 'gzip')

    expect(response.status).toBe(200)
    expect(response.headers['content-encoding']).toBe('gzip')
  })
})

describe('static files and fallback', () => {
  it('serves built assets with cache headers', async () => {
    const app = await loadApp()
    const asset = await request(app).get('/app.css')

    expect(asset.status).toBe(200)
    expect(asset.text).toContain('color: black')
    expect(asset.headers['cache-control']).toContain('max-age=3600')
  })

  it('does not cache the html entry', async () => {
    const app = await loadApp()
    const response = await request(app).get('/index.html')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-cache')
  })

  it('always revalidates the service worker script', async () => {
    await writeFile(path.join(distDir, 'sw.js'), 'self.addEventListener("fetch", () => {})')
    const app = await loadApp()
    const response = await request(app).get('/sw.js')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-cache')
  })

  it('always revalidates the audio manifest', async () => {
    await mkdir(path.join(distDir, 'audio'), { recursive: true })
    await writeFile(path.join(distDir, 'audio', 'manifest.json'), '{"files":[]}')
    const app = await loadApp()
    const response = await request(app).get('/audio/manifest.json')

    expect(response.status).toBe(200)
    expect(response.headers['cache-control']).toBe('no-cache')
  })

  it('falls back to index.html for client routes', async () => {
    const app = await loadApp()
    const response = await request(app).get('/case/1')

    expect(response.status).toBe(200)
    expect(response.text).toContain('声调侦探')
    expect(response.headers['content-type']).toContain('text/html')
  })

  it('returns 404 for missing asset files instead of the html shell', async () => {
    const app = await loadApp()

    for (const url of ['/assets/index-old.js', '/audio/missing.mp3?cache=1']) {
      const response = await request(app).get(url)
      expect(response.status).toBe(404)
      expect(response.headers['content-type']).not.toContain('text/html')
    }
  })

  it('returns json 404 for unknown api routes', async () => {
    const app = await loadApp()
    const response = await request(app).get('/api/missing')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })

  it('explains when the frontend is not built', async () => {
    const app = await loadApp({}, { distDir: path.join(distDir, 'missing') })
    const response = await request(app).get('/')

    expect(response.status).toBe(503)
    expect(response.text).toContain('前端尚未构建')
  })
})
