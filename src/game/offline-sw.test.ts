// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import swSource from '../../public/sw.js?raw'

const ORIGIN = 'https://game.test'
const SHELL = `${ORIGIN}/`
const SW_URL = `${ORIGIN}/sw.js`
const CACHE_NAME = 'tone-detective-shell-v3'

type Handler = (event: Record<string, unknown>) => void

class FakeResponse {
  readonly status: number
  readonly body: string
  readonly headers: Record<string, string>

  constructor(body = '', init: { status?: number; headers?: Record<string, string> } = {}) {
    this.body = body
    this.status = init.status ?? 200
    this.headers = init.headers ?? {}
  }

  get ok(): boolean {
    return this.status >= 200 && this.status < 300
  }

  get type(): string {
    return 'basic'
  }

  clone(): FakeResponse {
    return new FakeResponse(this.body, { status: this.status, headers: this.headers })
  }

  async text(): Promise<string> {
    return this.body
  }
}

function urlOf(key: unknown): string {
  const href = typeof key === 'string' ? key : (key as { url: string }).url
  return new URL(href).href
}

function createCaches() {
  const stores = new Map<string, Map<string, FakeResponse>>()

  const caches = {
    matches: stores,
    async open(name: string) {
      const store = stores.get(name) ?? new Map<string, FakeResponse>()
      stores.set(name, store)
      return {
        async put(key: unknown, response: FakeResponse) {
          store.set(urlOf(key), response)
        },
        async match(key: unknown) {
          const hit = store.get(urlOf(key))
          return hit ? hit.clone() : undefined
        }
      }
    },
    async keys() {
      return [...stores.keys()]
    },
    async delete(name: string) {
      return stores.delete(name)
    },
    async match(key: unknown) {
      for (const store of stores.values()) {
        const hit = store.get(urlOf(key))
        if (hit) return hit.clone()
      }
      return undefined
    }
  }

  return caches
}

function boot() {
  const listeners = new Map<string, Handler>()
  const fetchMock = vi.fn<(input: unknown, init?: unknown) => Promise<FakeResponse>>()
  const caches = createCaches()

  const scope = {
    location: new URL(SW_URL),
    addEventListener: (type: string, handler: Handler) => {
      listeners.set(type, handler)
    },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) }
  }

  const evaluate = new Function('self', 'caches', 'fetch', 'Response', 'URL', swSource)
  evaluate(scope, caches, fetchMock, FakeResponse, URL)

  async function dispatch(type: string, event: Record<string, unknown> = {}): Promise<unknown> {
    const handler = listeners.get(type)
    if (!handler) throw new Error(`missing ${type} listener`)

    let settled: Promise<unknown> | undefined
    handler({
      ...event,
      waitUntil: (promise: Promise<unknown>) => {
        settled = promise
      },
      respondWith: (promise: Promise<unknown>) => {
        settled = promise
      }
    })
    return settled ? await settled : undefined
  }

  return { caches, fetchMock, scope, dispatch, listeners }
}

function cacheStore(caches: ReturnType<typeof createCaches>): Map<string, FakeResponse> {
  return caches.matches.get(CACHE_NAME) ?? new Map<string, FakeResponse>()
}

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('install', () => {
  it('precaches the shell and same-origin static assets', async () => {
    const { caches, fetchMock, scope, dispatch } = boot()
    const html = [
      '<!doctype html><html><head>',
      '<link rel="stylesheet" crossorigin href="./assets/app.css">',
      '<link rel="manifest" href="https://cdn.other/manifest.json">',
      '</head><body>',
      '<script type="module" crossorigin src="./assets/app.js"></script>',
      '<script src="https://cdn.other/analytics.js"></script>',
      '</body></html>'
    ].join('')

    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url === SHELL) return new FakeResponse(html)
      if (url.endsWith('/audio/manifest.json')) return new FakeResponse('{"files":[]}')
      if (url.endsWith('/assets/app.js')) return new FakeResponse('console.log(1)')
      if (url.endsWith('/assets/app.css')) return new FakeResponse('body{}')
      return new FakeResponse('missing', { status: 404 })
    })

    await dispatch('install')

    const store = cacheStore(caches)
    expect([...store.keys()].sort()).toEqual(
      [`${ORIGIN}/assets/app.css`, `${ORIGIN}/assets/app.js`, `${ORIGIN}/audio/manifest.json`, SHELL].sort()
    )
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('cdn.other'))).toBe(false)
    expect(scope.skipWaiting).toHaveBeenCalledTimes(1)
  })

  it('still activates when the shell cannot be downloaded', async () => {
    const { fetchMock, scope, dispatch } = boot()
    fetchMock.mockRejectedValue(new Error('offline'))

    await expect(dispatch('install')).resolves.toBeUndefined()
    expect(scope.skipWaiting).toHaveBeenCalledTimes(1)
  })
})

describe('activate', () => {
  it('drops stale tone-detective caches and keeps unrelated ones', async () => {
    const { caches, scope, dispatch } = boot()
    caches.matches.set('tone-detective-shell-v0', new Map())
    caches.matches.set('another-app-cache', new Map())

    await dispatch('activate')

    expect(await caches.keys()).toEqual(['another-app-cache'])
    expect(scope.clients.claim).toHaveBeenCalledTimes(1)
  })
})

describe('fetch', () => {
  const navRequest = { method: 'GET', mode: 'navigate', url: `${ORIGIN}/parent` }
  const assetRequest = { method: 'GET', mode: 'cors', url: `${ORIGIN}/assets/app.js` }

  it('never intercepts api, non-GET or cross-origin requests', async () => {
    const { fetchMock, dispatch } = boot()

    await expect(
      dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: `${ORIGIN}/api/npc` } })
    ).resolves.toBeUndefined()
    await expect(
      dispatch('fetch', { request: { method: 'POST', mode: 'cors', url: `${ORIGIN}/api/npc` } })
    ).resolves.toBeUndefined()
    await expect(
      dispatch('fetch', { request: { method: 'GET', mode: 'cors', url: 'https://cdn.other/x.js' } })
    ).resolves.toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('serves navigations from the network and refreshes the cached shell', async () => {
    const { caches, fetchMock, dispatch } = boot()
    fetchMock.mockResolvedValue(new FakeResponse('<html>fresh</html>'))

    const response = (await dispatch('fetch', { request: navRequest })) as FakeResponse

    expect(response.body).toBe('<html>fresh</html>')
    expect(cacheStore(caches).get(SHELL)?.body).toBe('<html>fresh</html>')
  })

  it('falls back to the cached shell when navigation fails offline', async () => {
    const { caches, fetchMock, dispatch } = boot()
    const store = new Map<string, FakeResponse>()
    store.set(SHELL, new FakeResponse('<html>cached</html>'))
    caches.matches.set(CACHE_NAME, store)
    fetchMock.mockRejectedValue(new Error('offline'))

    const response = (await dispatch('fetch', { request: navRequest })) as FakeResponse

    expect(response.body).toBe('<html>cached</html>')
  })

  it('shows a friendly page when navigation fails and nothing is cached', async () => {
    const { fetchMock, dispatch } = boot()
    fetchMock.mockRejectedValue(new Error('offline'))

    const response = (await dispatch('fetch', { request: navRequest })) as FakeResponse

    expect(response.status).toBe(503)
    expect(response.body).toContain('当前离线')
  })

  it('revalidates the audio manifest online and falls back to the cached copy offline', async () => {
    const { caches, fetchMock, dispatch } = boot()
    const manifestRequest = { method: 'GET', mode: 'cors', url: `${ORIGIN}/audio/manifest.json` }
    const store = new Map<string, FakeResponse>()
    store.set(manifestRequest.url, new FakeResponse('{"files":["old.mp3"]}'))
    caches.matches.set(CACHE_NAME, store)
    fetchMock.mockResolvedValue(new FakeResponse('{"files":["new.mp3"]}'))

    const fresh = (await dispatch('fetch', { request: manifestRequest })) as FakeResponse

    expect(fresh.body).toBe('{"files":["new.mp3"]}')
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'reload' })
    expect(cacheStore(caches).get(manifestRequest.url)?.body).toBe('{"files":["new.mp3"]}')

    fetchMock.mockRejectedValue(new Error('offline'))
    const offline = (await dispatch('fetch', { request: manifestRequest })) as FakeResponse

    expect(offline.body).toBe('{"files":["new.mp3"]}')
  })

  it('serves cached assets without touching the network', async () => {
    const { caches, fetchMock, dispatch } = boot()
    const store = new Map<string, FakeResponse>()
    store.set(assetRequest.url, new FakeResponse('cached-js'))
    caches.matches.set(CACHE_NAME, store)

    const response = (await dispatch('fetch', { request: assetRequest })) as FakeResponse

    expect(response.body).toBe('cached-js')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('downloads and caches assets on a cold request', async () => {
    const { caches, fetchMock, dispatch } = boot()
    fetchMock.mockResolvedValue(new FakeResponse('fresh-js'))

    const response = (await dispatch('fetch', { request: assetRequest })) as FakeResponse

    expect(response.body).toBe('fresh-js')
    expect(cacheStore(caches).get(assetRequest.url)?.body).toBe('fresh-js')
  })

  it('reports offline for uncached assets instead of crashing', async () => {
    const { fetchMock, dispatch } = boot()
    fetchMock.mockRejectedValue(new Error('offline'))

    const response = (await dispatch('fetch', { request: assetRequest })) as FakeResponse

    expect(response.status).toBe(504)
  })
})
