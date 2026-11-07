const SW_FILE = 'sw.js'

export function registerOffline(options: { enabled?: boolean } = {}): void {
  const enabled = options.enabled ?? import.meta.env.PROD
  if (!enabled) return
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  if (typeof document === 'undefined') return

  const swUrl = new URL(SW_FILE, document.baseURI).href
  try {
    void navigator.serviceWorker.register(swUrl).catch(() => {
      // 离线缓存只是增强能力，注册失败不阻塞游戏
    })
  } catch {
    // 某些浏览器在隐私模式下会同步抛出
  }
}
