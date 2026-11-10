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

  it('plays the tone contour, not mispronounced pinyin, when a syllable has neither recording nor character', async () => {
    manifest([])
    const { playSyllable } = await import('./audio')

    // s_e_3 (sě) has no recording and no usable single character, so it must not
    // read the marked-pinyin string as English letters; it falls back to the tone contour.
    await playSyllable(SYLLABLE_BY_ID.get('s_e_3')!, 1)

    expect(speak).not.toHaveBeenCalled()
  })

  it('remembers that the sound came from the recording, for the report button', async () => {
    manifest(['zero_a_1.mp3'])
    const { playSyllable, lastPlaybackInfo } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('zero_a_1')!, 0.9)

    expect(lastPlaybackInfo()).toMatchObject({
      file: 'zero_a_1.mp3',
      source: 'file',
      rate: 0.9
    })
  })

  it('remembers the fallback character when speech synthesis was used', async () => {
    manifest([])
    const { playSyllable, lastPlaybackInfo } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('s_e_4')!, 1)

    expect(lastPlaybackInfo()).toMatchObject({ file: 's_e_4.mp3', source: 'speech', text: '色' })
  })

  it('remembers the tone contour when no recording and no character exist', async () => {
    manifest([])
    const { playSyllable, lastPlaybackInfo } = await import('./audio')

    await playSyllable(SYLLABLE_BY_ID.get('s_e_3')!, 1)

    expect(lastPlaybackInfo()).toMatchObject({ file: 's_e_3.mp3', source: 'tone' })
  })

  it('speaks the fallback character when a syllable has a character but no recording', async () => {
    manifest([])
    const { playSyllable } = await import('./audio')

    // s_e_4 (sè) has no recording in this manifest but does have a character (色),
    // so it is spoken as a real Chinese syllable rather than the pinyin string.
    await playSyllable(SYLLABLE_BY_ID.get('s_e_4')!, 1)

    expect(speak).toHaveBeenCalledTimes(1)
    expect(speak.mock.calls[0][0].text).toBe('色')
  })
})
