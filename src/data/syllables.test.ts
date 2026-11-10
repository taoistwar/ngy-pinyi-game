import { describe, expect, it } from 'vitest'
import {
  BASES,
  BY_BASE,
  COVERAGE,
  FINALS,
  INITIALS,
  MEDIAL_OPTIONS,
  SYLLABLES,
  SYLLABLE_BY_ID,
  WHOLE_BASES,
  WHOLE_SYLLABLES
} from './syllables'

describe('coverage', () => {
  it('counts 23 initials, 24 finals, 402 bases and 1606 tone syllables', () => {
    expect(INITIALS).toHaveLength(23)
    expect(FINALS).toHaveLength(24)
    expect(WHOLE_SYLLABLES).toHaveLength(16)
    expect(BASES).toHaveLength(402)
    expect(SYLLABLES).toHaveLength(1606)
    expect(COVERAGE).toEqual({ initials: 23, finals: 24, bases: 402, syllables: 1606 })
  })

  it('excludes non-existent tone combinations (ruō, diú)', () => {
    expect(SYLLABLE_BY_ID.has('r_uo_1')).toBe(false)
    expect(SYLLABLE_BY_ID.has('d_iu_2')).toBe(false)
    // their siblings still exist
    expect(SYLLABLE_BY_ID.has('r_uo_4')).toBe(true)
    expect(SYLLABLE_BY_ID.has('d_iu_1')).toBe(true)
  })

  it('gives every base four tones in order (except the 2 deleted non-existent combos)', () => {
    // ruo / diu lost a tone (ruō=r_uo_1 and diú=d_iu_2 don't exist in standard
    // Mandarin), so those two bases have 3 tones; every other base has all 4.
    const expectedTones = (base: string): number[] => {
      if (base === 'ruo') return [2, 3, 4] // ruō (1st) deleted
      if (base === 'diu') return [1, 3, 4] // diú (2nd) deleted
      return [1, 2, 3, 4]
    }
    expect(BY_BASE.size).toBe(402)
    for (const [base, group] of BY_BASE) {
      const tones = group.map((item) => item.tone)
      expect(tones, base).toEqual(expectedTones(base))
      expect(new Set(group.map((item) => item.base))).toEqual(new Set([base]))
    }
  })

  it('keeps syllable ids unique and resolvable', () => {
    expect(SYLLABLE_BY_ID.size).toBe(SYLLABLES.length)
    for (const syllable of SYLLABLES) {
      expect(SYLLABLE_BY_ID.get(syllable.id)).toBe(syllable)
    }
  })
})

describe('syllable shape', () => {
  it('never stores the written v placeholder', () => {
    for (const syllable of SYLLABLES) {
      expect(syllable.base).not.toContain('v')
      expect(syllable.final).not.toContain('v')
      expect(syllable.id).not.toContain('ü')
    }
  })

  it('excludes invalid combinations such as bü, gi, ki and hi', () => {
    for (const base of ['bü', 'jü', 'qü', 'xü', 'gi', 'ki', 'hi', 'fi']) {
      expect(BY_BASE.has(base), base).toBe(false)
    }
  })

  it('marks j/q/x + u as an umlaut final', () => {
    const expectations: Array<[string, string]> = [
      ['ju', 'ü'],
      ['jue', 'üe'],
      ['juan', 'üan'],
      ['jun', 'ün'],
      ['qu', 'ü'],
      ['que', 'üe'],
      ['quan', 'üan'],
      ['qun', 'ün'],
      ['xu', 'ü'],
      ['xue', 'üe'],
      ['xuan', 'üan'],
      ['xun', 'ün']
    ]

    for (const [base, final] of expectations) {
      const syllable = BY_BASE.get(base)?.[0]
      expect(syllable, base).toBeDefined()
      expect(syllable?.final).toBe(final)
      expect(syllable?.umlaut).toBe(true)
      expect(syllable?.writtenFinal).not.toBe(final)
    }
  })

  it('separates whole, zero-initial and triple syllables', () => {
    const whole = SYLLABLES.filter((item) => item.whole)
    const zeroInitialBases = new Set(SYLLABLES.filter((item) => item.zeroInitial).map((item) => item.base))
    const triple = SYLLABLES.filter((item) => item.triple && !item.whole)

    expect(whole).toHaveLength(16 * 4)
    expect(new Set(whole.map((item) => item.base))).toEqual(new Set(WHOLE_BASES))
    expect(zeroInitialBases.size).toBe(12)
    expect(triple.length).toBeGreaterThan(0)
    expect(triple.every((item) => item.group === 'triple')).toBe(true)
    expect(triple.every((item) => MEDIAL_OPTIONS.includes(item.medial))).toBe(true)
  })

  it('marks every tone with a combining tone character', () => {
    for (const syllable of SYLLABLES) {
      expect(syllable.pinyin, syllable.id).not.toBe(syllable.base)
      expect(Array.from(syllable.pinyin)).toHaveLength(Array.from(syllable.base).length)
    }
  })
})
