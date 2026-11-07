import { describe, expect, it } from 'vitest'
import { pinyin } from 'pinyin-pro'
import { markTone } from '../game/tone'
import { BASES, BY_BASE } from './syllables'
import { characterFor, WORDS } from './words'

// 这些音节凑不出两个常用词：o / ei / eng / chua / nou 基本只见于叹词或生僻字；
// shei 的唯一常用字「谁」在参考库里读 shuí，与 shei 的口语读音冲突。
const RARE_BASES = new Set(['chua', 'ei', 'eng', 'nou', 'o', 'shei'])

// 这些音节的代表汉字是多音字，单念会读成别的声调；词语内有上下文时仍读对。
// 新增词语若改变 characterFor 的首次取字，会出现新的组合，必须在这里显式确认。
const POLYPHONE_TTS = new Set([
  'pian2', 'dei3', 'ga1', 'juan3', 'fa4', 'zang4', 'zuan1', 'cen1', 'ci1', 'cuan2',
  'piao4', 'diao4', 'hang2', 'jiao4', 'xing4', 'zhang3'
])

function toneNumber(syllable: string): { base: string; tone: number } {
  const match = syllable.match(/^([a-zü]+)([0-5])$/)
  if (!match) throw new Error(`unexpected pinyin: ${syllable}`)
  return { base: match[1], tone: Number(match[2]) === 5 ? 0 : Number(match[2]) }
}

describe('words', () => {
  it('has at least 300 entries', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(300)
  })

  it('associates every teachable base with at least two words', () => {
    const wordsByBase = new Map<string, Set<string>>()
    for (const base of BASES) wordsByBase.set(base, new Set())
    for (const word of WORDS) {
      for (const part of word.parts) {
        wordsByBase.get(part.base)?.add(word.id)
      }
    }

    const missing = BASES.filter(
      (base) => !RARE_BASES.has(base) && (wordsByBase.get(base)?.size ?? 0) < 2
    )
    expect(missing).toEqual([])
  })

  it('keeps the rare-base exception list in sync with the syllable table', () => {
    for (const base of RARE_BASES) {
      expect(BASES, base).toContain(base)
    }
  })

  it('uses unique ids and unique words', () => {
    expect(new Set(WORDS.map((word) => word.id)).size).toBe(WORDS.length)
    expect(new Set(WORDS.map((word) => word.word)).size).toBe(WORDS.length)
  })

  it('aligns every part with one character and a valid base', () => {
    for (const word of WORDS) {
      const chars = Array.from(word.word)
      expect(word.parts.length, word.word).toBe(chars.length)
      for (const part of word.parts) {
        expect(BY_BASE.has(part.base), `${word.word} ${part.base}`).toBe(true)
        expect(part.tone, `${word.word} ${part.base}`).toBeGreaterThanOrEqual(0)
        expect(part.tone, `${word.word} ${part.base}`).toBeLessThanOrEqual(4)
      }
    }
  })

  it('renders pinyin from markTone and keeps the audio id stable', () => {
    for (const word of WORDS) {
      expect(word.pinyin, word.word).toBe(
        word.parts.map((part) => markTone(part.base, part.tone)).join(' ')
      )
      expect(word.audioId).toBe(`word_${word.id}`)
    }
  })

  it('keeps single-character TTS readings within the known polyphone list', () => {
    const mismatches = new Set<string>()
    for (const [base, group] of BY_BASE) {
      for (const syllable of group) {
        const char = characterFor(base, syllable.tone)
        if (!char) continue
        const auto = toneNumber((pinyin(char, { type: 'array', toneType: 'num' }) as string[])[0])
        if (auto.base !== base || auto.tone !== syllable.tone) {
          mismatches.add(`${base}${syllable.tone}`)
        }
      }
    }
    expect([...mismatches].sort()).toEqual([...POLYPHONE_TTS].sort())
  })

  it('falls back to a Chinese character for syllables without words', () => {
    expect(characterFor('ti', 4)).toBe('替')
  })

  it('agrees with the reference dictionary on full-tone syllables', () => {
    const mismatches: string[] = []
    for (const word of WORDS) {
      const auto = pinyin(word.word, {
        type: 'array',
        toneType: 'num',
        nonZh: 'consecutive'
      }) as string[]
      word.parts.forEach((part, index) => {
        if (part.tone === 0) return
        const expected = toneNumber(auto[index])
        if (expected.base !== part.base || expected.tone !== part.tone) {
          mismatches.push(
            `${word.word}: stored ${part.base}${part.tone}, reference ${expected.base}${expected.tone}`
          )
        }
      })
    }
    expect(mismatches).toEqual([])
  })
})
