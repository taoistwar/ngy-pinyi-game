// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerOffline } from './offline'

function installServiceWorker(register: ReturnType<typeof vi.fn>): void {
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { register }
  })
}

function removeServiceWorker(): void {
  Reflect.deleteProperty(navigator, 'serviceWorker')
}

afterEach(() => {
  removeServiceWorker()
  vi.restoreAllMocks()
})

describe('registerOffline', () => {
  it('stays idle outside production builds', () => {
    const register = vi.fn().mockResolvedValue(undefined)
    installServiceWorker(register)

    registerOffline()

    expect(register).not.toHaveBeenCalled()
  })

  it('stays idle when the browser has no service worker support', () => {
    removeServiceWorker()

    expect(() => registerOffline({ enabled: true })).not.toThrow()
  })

  it('registers sw.js relative to the current page', () => {
    const register = vi.fn().mockResolvedValue(undefined)
    installServiceWorker(register)

    registerOffline({ enabled: true })

    expect(register).toHaveBeenCalledTimes(1)
    const [url] = register.mock.calls[0]
    expect(String(url)).toBe(new URL('sw.js', document.baseURI).href)
  })

  it('swallows registration failures', async () => {
    const register = vi.fn().mockRejectedValue(new Error('unsupported'))
    installServiceWorker(register)

    expect(() => registerOffline({ enabled: true })).not.toThrow()
    await Promise.resolve()
    expect(register).toHaveBeenCalledTimes(1)
  })
})
