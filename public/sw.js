const CACHE_PREFIX = 'tone-detective-'
const CACHE_NAME = `${CACHE_PREFIX}shell-v3`
const SHELL_URL = new URL('./', self.location.href)
const FALLBACK_URL = new URL('./index.html', self.location.href)
const MANIFEST_URL = new URL('./audio/manifest.json', self.location.href)

const OFFLINE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>声调侦探 · 当前离线</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f7f1e3;color:#3b3228;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:320px;padding:28px 24px;text-align:center;background:#fffdf7;border-radius:20px;box-shadow:0 10px 30px rgba(59,50,40,.12)}
h1{margin:0 0 12px;font-size:20px}
p{margin:0 0 18px;font-size:14px;line-height:1.7;color:#6b5f52}
a{display:inline-block;padding:10px 22px;border-radius:999px;background:#2f6f5e;color:#fff;font-size:14px;text-decoration:none}
</style>
</head>
<body>
<main>
<h1>当前离线</h1>
<p>这一页还没有缓存。联网后重新打开，已缓存的案件就能继续练习。</p>
<a href="./">重新载入</a>
</main>
</body>
</html>`

self.addEventListener('install', (event) => {
  event.waitUntil(
    precache()
      .catch(() => {
        // 预缓存失败也要让新的 Service Worker 接管
      })
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  let url
  try {
    url = new URL(request.url)
  } catch {
    return
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate') {
    event.respondWith(respondNavigation(request))
    return
  }
  event.respondWith(respondAsset(request))
})

async function precache() {
  const cache = await caches.open(CACHE_NAME)
  const response = await fetch(SHELL_URL.href, { cache: 'reload' })
  if (!response.ok) return

  await cache.put(SHELL_URL.href, response.clone())
  const html = await response.text()
  const urls = new Set([...extractAssetUrls(html), MANIFEST_URL.href])

  await Promise.all(
    [...urls].map(async (url) => {
      try {
        const asset = await fetch(url, { cache: 'reload' })
        if (asset.ok) await cache.put(url, asset)
      } catch {
        // 单个资源缺失不阻塞安装，运行时还会再尝试
      }
    })
  )
}

function extractAssetUrls(html) {
  const urls = []
  const pattern = /(?:src|href)="([^"]+)"/g
  let match

  while ((match = pattern.exec(html))) {
    const raw = match[1]
    if (!raw || raw.startsWith('data:') || raw.startsWith('#')) continue

    let url
    try {
      url = new URL(raw, SHELL_URL.href)
    } catch {
      continue
    }
    if (url.origin !== self.location.origin) continue
    urls.push(url.href)
  }

  return urls
}

async function respondNavigation(request) {
  const cache = await caches.open(CACHE_NAME)

  try {
    const response = await fetch(request)
    if (response.ok) {
      try {
        await cache.put(SHELL_URL.href, response.clone())
      } catch {
        // 缓存写入失败时仍然返回网络结果
      }
    }
    return response
  } catch {
    const cached = (await cache.match(SHELL_URL.href)) || (await cache.match(FALLBACK_URL.href))
    return cached || offlinePage()
  }
}

async function respondAsset(request) {
  const url = new URL(request.url)
  if (url.pathname.endsWith('/audio/manifest.json')) return respondManifest(request)

  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response.status === 200 && response.type === 'basic') {
      try {
        await cache.put(request, response.clone())
      } catch {
        // 配额不足等情况不影响本次请求
      }
    }
    return response
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' })
  }
}

async function respondManifest(request) {
  const cache = await caches.open(CACHE_NAME)

  try {
    // 清单用 force-cache 请求，必须显式 reload 才能真正回源
    const response = await fetch(request, { cache: 'reload' })
    if (!response.ok) {
      const cached = await cache.match(request)
      if (cached) return cached
      return response
    }
    try {
      await cache.put(request, response.clone())
    } catch {
      // 缓存写入失败时仍返回网络结果
    }
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    return new Response('{"files":[]}', {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}

function offlinePage() {
  return new Response(OFFLINE_HTML, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  })
}
