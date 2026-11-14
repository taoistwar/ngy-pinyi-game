// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SYLLABLES } from '../data/syllables'
import { loadManifestFiles, playSyllable, speakNpc } from './audio'

type Utterance = {
  text: string
  lang: string
  rate: number
  pitch: number
  volume: number
}

let speak: ReturnType<typeof vi.fn>
let cancel: ReturnType<typeof vi.fn>

beforeEach(() => {
  speak = vi.fn()
  cancel = vi.fn()
  vi.stubGlobal('speechSynthesis', { speak, cancel })
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string
      lang = ''
      rate = 1
      pitch = 1
      volume = 1

      constructor(text: string) {
        this.text = text
      }
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('speakNpc', () => {
  it('cancels previous speech and reads the line in Chinese', () => {
    speakNpc('再听一次，注意声音的尾巴。')

    expect(cancel).toHaveBeenCalledTimes(1)
    expect(speak).toHaveBeenCalledTimes(1)
    const utterance = speak.mock.calls[0][0] as Utterance
    expect(utterance.text).toBe('再听一次，注意声音的尾巴。')
    expect(utterance.lang).toBe('zh-CN')
    expect(utterance.rate).toBeGreaterThan(0)
  })

  it('ignores empty lines', () => {
    speakNpc('   ')

    expect(speak).not.toHaveBeenCalled()
    expect(cancel).not.toHaveBeenCalled()
  })

  it('stays silent when speech synthesis is unavailable', () => {
    vi.stubGlobal('speechSynthesis', undefined)

    expect(() => speakNpc('好耳朵')).not.toThrow()
    expect(speak).not.toHaveBeenCalled()
  })
})

describe('playSyllable', () => {
  beforeEach(() => {
    vi.stubGlobal('Audio', class { playbackRate = 1; play = () => Promise.reject(new Error('no file')) })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ files: ['missing.mp3'] }) }))
  })

  it('reads the single-reading character when the recording is missing', async () => {
    const syllable = SYLLABLES.find((item) => item.base === 'zang' && item.tone === 4)
    expect(syllable).toBeDefined()

    await playSyllable(syllable!)

    const utterance = speak.mock.calls[0][0] as Utterance
    expect(utterance.text).toBe('葬')
  })
})

describe('loadManifestFiles', () => {
  // audio.ts 的清单是模块级缓存：动态导入新模块实例（resetModules）让缓存独立。
  // 注意：不要在这里 unstubAllGlobals——顶层 beforeEach stub 的 speechSynthesis
  // 与用例里先 stub 的 fetch 都要保留。
  async function fresh() {
    vi.resetModules()
    return import('./audio')
  }

  it('returns the file list from a successful manifest response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ files: ['a.mp3', 'b.mp3'] }) }))
    const mod = await fresh()
    expect(await mod.loadManifestFiles()).toEqual(['a.mp3', 'b.mp3'])
  })

  it('returns an empty list when the manifest is missing or invalid', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: () => Promise.reject(new Error('nope')) }))
    const mod = await fresh()
    expect(await mod.loadManifestFiles()).toEqual([])
  })

  it('caches the first successful list for later calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ files: ['only.mp3'] }) })
    vi.stubGlobal('fetch', fetchMock)
    const mod = await fresh()
    expect(await mod.loadManifestFiles()).toEqual(['only.mp3'])
    expect(await mod.loadManifestFiles()).toEqual(['only.mp3'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
