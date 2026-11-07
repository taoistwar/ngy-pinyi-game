import { describe, expect, it } from 'vitest'
import { pinyin } from 'pinyin-pro'
import { BY_BASE } from './syllables'
import { SINGLE_CHAR_FALLBACKS } from './single-char-fallbacks'
import { characterFor } from './words'

function firstReading(char: string): string {
  return (pinyin(char, { type: 'array', toneType: 'num', multiple: true }) as string[])[0]
}

describe('single-char fallbacks', () => {
  it('covers at least 500 syllables missing from the word library', () => {
    expect(Object.keys(SINGLE_CHAR_FALLBACKS).length).toBeGreaterThanOrEqual(500)
  })

  it('only maps valid syllable keys to single CJK characters', () => {
    const invalid = Object.entries(SINGLE_CHAR_FALLBACKS).filter(([key, char]) => {
      const match = key.match(/^(.+):([1-4])$/)
      return !match || !BY_BASE.has(match[1]) || !/^[\u4e00-\u9fff]$/.test(char)
    })
    expect(invalid).toEqual([])
  })

  it('keeps every fallback on its reference reading', () => {
    const mismatches = Object.entries(SINGLE_CHAR_FALLBACKS).filter(([key, char]) => {
      const [base, tone] = key.split(':')
      return firstReading(char) !== `${base}${tone}`
    })
    expect(mismatches).toEqual([])
  })

  it('fills the audible gaps with the intended characters', () => {
    expect(characterFor('ti', 4)).toBe('替')
    expect(characterFor('bai', 3)).toBe('百')
    expect(characterFor('beng', 2)).toBe('甭')
    expect(characterFor('nou', 4)).toBe('耨')
    expect(characterFor('pou', 2)).toBe('裒')
    expect(characterFor('chua', 1)).toBe('欻')
    expect(characterFor('eng', 1)).toBe('鞥')
  })
})
