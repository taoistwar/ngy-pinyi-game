import { describe, expect, it } from 'vitest'
import { markTone, toneClass, TONE_DESCRIPTIONS, TONE_NAMES, TONE_PATHS, TONE_SYMBOLS } from './tone'

describe('markTone', () => {
  it('marks the four tones on a simple final', () => {
    expect(markTone('ma', 1)).toBe('mā')
    expect(markTone('ma', 2)).toBe('má')
    expect(markTone('ma', 3)).toBe('mǎ')
    expect(markTone('ma', 4)).toBe('mà')
  })

  it('leaves neutral tone unmarked', () => {
    expect(markTone('ma', 0)).toBe('ma')
    expect(markTone('de', 0)).toBe('de')
  })

  it('prefers a over o and e', () => {
    expect(markTone('tiao', 2)).toBe('tiáo')
    expect(markTone('kuai', 4)).toBe('kuài')
    expect(markTone('xue', 2)).toBe('xué')
  })

  it('marks o when there is no a', () => {
    expect(markTone('guo', 2)).toBe('guó')
    expect(markTone('dou', 3)).toBe('dǒu')
  })

  it('marks e when there is no a or o', () => {
    expect(markTone('ge', 1)).toBe('gē')
    expect(markTone('er', 2)).toBe('ér')
    expect(markTone('nüe', 4)).toBe('nüè')
  })

  it('marks the u in iu and the i in ui', () => {
    expect(markTone('liu', 2)).toBe('liú')
    expect(markTone('jiu', 3)).toBe('jiǔ')
    expect(markTone('gui', 1)).toBe('guī')
    expect(markTone('shui', 3)).toBe('shuǐ')
  })

  it('handles ü and leaves consonants untouched', () => {
    expect(markTone('lü', 4)).toBe('lǜ')
    expect(markTone('nü', 3)).toBe('nǚ')
    expect(markTone('m', 2)).toBe('m')
  })
})

describe('tone metadata', () => {
  it('covers every tone including neutral', () => {
    for (const tone of [0, 1, 2, 3, 4]) {
      expect(TONE_NAMES[tone]).toBeTruthy()
      expect(TONE_DESCRIPTIONS[tone]).toBeTruthy()
      expect(TONE_PATHS[tone]).toBeTruthy()
    }
  })

  it('builds the css class name', () => {
    expect(toneClass(0)).toBe('tone-0')
    expect(toneClass(4)).toBe('tone-4')
  })

  it('offers a distinct symbol for each of the four tones', () => {
    const marks = [1, 2, 3, 4].map((tone) => TONE_SYMBOLS[tone])
    expect(marks).toEqual(['ˉ', 'ˊ', 'ˇ', 'ˋ'])
    expect(new Set(marks).size).toBe(4)
  })
})
