import { describe, expect, it } from 'vitest'
import { NONEXISTENT_TONE_SYLLABLE_IDS } from './nonexistent-tone-syllables'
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
  it('counts 23 initials, 24 finals, 402 bases and 1321 tone syllables', () => {
    expect(INITIALS).toHaveLength(23)
    expect(FINALS).toHaveLength(24)
    expect(WHOLE_SYLLABLES).toHaveLength(16)
    expect(BASES).toHaveLength(402)
    expect(SYLLABLES).toHaveLength(1321)
    expect(COVERAGE).toEqual({ initials: 23, finals: 24, bases: 402, syllables: 1321 })
  })

  it('excludes non-existent tone combinations (ruō, diú)', () => {
    expect(SYLLABLE_BY_ID.has('r_uo_1')).toBe(false)
    expect(SYLLABLE_BY_ID.has('d_iu_2')).toBe(false)
    // their siblings still exist
    expect(SYLLABLE_BY_ID.has('r_uo_4')).toBe(true)
    expect(SYLLABLE_BY_ID.has('d_iu_1')).toBe(true)
  })

  it('drops every combination that no Chinese character reads', () => {
    // 抽样的“没有汉字”组合：dián / zē 是用户 2026-11-30 点名的两条，
    // 其余几条来自字典扫描（bán、fǒ、rī/rí/rǐ、sě、nōu、ēr）。
    for (const id of ['d_ian_2', 'z_e_1', 'b_an_2', 'f_o_3', 'r_i_1', 'r_i_2', 'r_i_3', 's_e_3', 'n_ou_1', 'zero_er_1']) {
      expect(SYLLABLE_BY_ID.has(id), id).toBe(false)
    }
    // 有汉字（哪怕是生僻字）的组合必须留着，这条防的是“一刀切删过头”。
    for (const id of ['q_ie_1', 'zh_ao_2', 'sh_e_3', 'n_an_4', 'l_a_3', 'p_ai_3', 'h_a_3', 'b_ie_4', 'l_ai_3', 'r_i_4']) {
      expect(SYLLABLE_BY_ID.has(id), id).toBe(true)
    }
    expect(NONEXISTENT_TONE_SYLLABLE_IDS.size).toBe(285)
    for (const id of NONEXISTENT_TONE_SYLLABLE_IDS) {
      expect(SYLLABLE_BY_ID.has(id), id).toBe(false)
    }
  })

  it('keeps each base with at least one tone, in ascending order', () => {
    expect(BY_BASE.size).toBe(402)
    for (const [base, group] of BY_BASE) {
      const tones = group.map((item) => item.tone)
      expect(tones.length, base).toBeGreaterThan(0)
      expect(tones, base).toEqual([...tones].sort((a, b) => a - b))
      expect(new Set(tones).size, base).toBe(tones.length)
      expect(new Set(group.map((item) => item.base))).toEqual(new Set([base]))
    }
    // ruō/ruǒ/diú/diǔ 都找不到读这些声调的汉字，只剩能读的声调。
    expect(BY_BASE.get('ruo')?.map((item) => item.tone)).toEqual([2, 4])
    expect(BY_BASE.get('diu')?.map((item) => item.tone)).toEqual([1])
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

    // 16 个整体认读音节 × 4 声 = 64，其中 rī/rí/rǐ、sī/sí/sǐ 之类没有汉字的组合
    // （见 NONEXISTENT_TONE_SYLLABLE_IDS）已剔除，剩 59 条。
    expect(whole).toHaveLength(59)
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
