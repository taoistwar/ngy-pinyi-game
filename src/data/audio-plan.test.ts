import { describe, expect, it } from 'vitest'
import { pinyin } from 'pinyin-pro'
import { BY_BASE, SYLLABLES } from './syllables'
import { AUDIO_CHAR_OVERRIDES, AUDIO_SKIP, audioTextFor } from './audio-plan'

function firstReading(char: string): string {
  return (pinyin(char, { type: 'array', toneType: 'num', multiple: true }) as string[])[0]
}

describe('audio plan', () => {
  it('uses single-reading characters whose first reading matches the target tone', () => {
    const mismatches = Object.entries(AUDIO_CHAR_OVERRIDES).filter(([key, char]) => {
      const match = key.match(/^(.+):([1-4])$/)
      return !match || firstReading(char) !== `${match[1]}${match[2]}`
    })
    expect(mismatches).toEqual([])
  })

  it('only skips valid syllables that fall back to browser speech', () => {
    for (const key of AUDIO_SKIP) {
      const [base, tone] = key.split(':')
      expect(BY_BASE.has(base)).toBe(true)
      expect(['1', '2', '3', '4']).toContain(tone)
    }
    expect(AUDIO_SKIP.has('dei:3')).toBe(true)
  })

  it('keeps every planned syllable on its reference reading', () => {
    const mismatches = SYLLABLES.filter((syllable) => {
      const text = audioTextFor(syllable.base, syllable.tone)
      return text && firstReading(text) !== `${syllable.base}${syllable.tone}`
    }).map((syllable) => syllable.id)
    expect(mismatches).toEqual([])
  })

  it('prefers the override character for polyphonic syllables', () => {
    expect(audioTextFor('zang', 4)).toBe('葬')
    expect(audioTextFor('hang', 2)).toBe('航')
    expect(audioTextFor('zhang', 3)).toBe('掌')
    expect(audioTextFor('dei', 3)).toBeUndefined()
  })
})
