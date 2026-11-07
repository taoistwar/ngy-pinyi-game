// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SYLLABLE_BY_ID } from '../data/syllables'
import { WORDS } from '../data/words'

type FakeAudio = {
  url: string
  playbackRate: number
  pause: ReturnType<typeof vi.fn>
  play: ReturnType<typeof vi.fn>
}

let fetchMock: ReturnType<typeof vi.fn>
let speak: ReturnType<typeof vi.fn>
let audioInstances: FakeAudio[]
let playResult: () => Promise<void>

beforeEach(() => {
  vi.resetModules()
  audioInstances = []
  playResult = async () => undefined
  fetchMock = vi.fn()
  speak = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() })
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
  vi.stubGlobal(
    'Audio',
    class {
      url: string
      playbackRate = 1
      pause = vi.fn()
      play = vi.fn(() => playResult())

      constructor(url: string) {
        this.url = url
        audioInstances.push(this as unknown as FakeAudio)
      }
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function manifest(files: string[]) {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ files }) })
}

describe('recording playback', () => {
  it('plays the mp3 when the manifest lists it', async () => {
    manifest(['zero_a_1.mp3'])
    const { playSyllable } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('zero_a_1')!, 1)

    expect(audioInstances).toHaveLength(1)
    expect(audioInstances[0].url).toContain('audio/zero_a_1.mp3')
    expect(audioInstances[0].playbackRate).toBe(1)
    expect(audioInstances[0].play).toHaveBeenCalledTimes(1)
    expect(speak).not.toHaveBeenCalled()
  })

  it('falls back to speech synthesis when the recording is missing', async () => {
    manifest([])
    const { playSyllable } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('zero_a_1')!, 1)

    expect(audioInstances).toHaveLength(0)
    expect(speak).toHaveBeenCalledTimes(1)
  })

  it('falls back to speech synthesis when playback fails', async () => {
    manifest(['zero_a_1.mp3'])
    playResult = async () => {
      throw new Error('blocked')
    }
    const { playSyllable } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('zero_a_1')!, 1)

    expect(speak).toHaveBeenCalledTimes(1)
    expect(speak.mock.calls[0][0].text).toBeTruthy()
  })

  it('plays recorded words at the requested rate', async () => {
    const word = WORDS[0]
    manifest([`${word.audioId}.mp3`])
    const { playWord } = await import('./audio')

    await playWord(word, 0.9)

    expect(audioInstances).toHaveLength(1)
    expect(audioInstances[0].url).toContain(`audio/${word.audioId}.mp3`)
    expect(audioInstances[0].playbackRate).toBe(0.9)
    expect(speak).not.toHaveBeenCalled()
  })
})
