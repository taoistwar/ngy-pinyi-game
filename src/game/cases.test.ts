import { describe, expect, it } from 'vitest'
import { BASES, BY_BASE, WHOLE_SYLLABLES } from '../data/syllables'
import { CASES, CASE_BY_ID, caseBases, isCaseUnlocked, type CaseId } from './cases'

const SIMPLE = new Set(['a', 'o', 'e', 'i', 'u', 'ü'])
const COMPOUND = new Set([
  'ai',
  'ei',
  'ui',
  'ao',
  'ou',
  'iu',
  'ie',
  'üe',
  'er',
  'ia',
  'ua',
  'uo',
  'iao',
  'uai'
])
const NASAL = new Set([
  'an',
  'en',
  'in',
  'un',
  'ün',
  'ang',
  'eng',
  'ing',
  'ong',
  'iong',
  'ian',
  'iang',
  'üan',
  'uan',
  'uang'
])

function first(base: string) {
  const group = BY_BASE.get(base)
  if (!group) throw new Error(`unknown base ${base}`)
  return group[0]
}

describe('case definitions', () => {
  it('defines nine unique cases in teaching order', () => {
    expect(CASES).toHaveLength(9)
    expect(new Set(CASES.map((item) => item.id)).size).toBe(9)
    expect(CASES.map((item) => item.id)).toEqual([
      'case1',
      'case2',
      'case3',
      'case4',
      'case5',
      'case6',
      'special_a',
      'special_b',
      'special_c'
    ])
    expect(CASE_BY_ID.get('case1')?.title).toBe('单韵母与四声')
    expect(CASE_BY_ID.get('special_c')?.mode).toBe(3)
  })

  it('gives every case a non-empty pool of unique valid bases', () => {
    for (const item of CASES) {
      const bases = caseBases(item.id)
      expect(bases.length, item.id).toBeGreaterThan(0)
      expect(new Set(bases).size, item.id).toBe(bases.length)
      for (const base of bases) {
        expect(BY_BASE.has(base), `${item.id} ${base}`).toBe(true)
      }
    }
  })

  it('case 1 only uses simple finals and skips whole syllables', () => {
    const bases = caseBases('case1')
    for (const base of bases) {
      expect(SIMPLE.has(first(base).final), base).toBe(true)
      expect(first(base).whole, base).toBe(false)
    }
    expect(bases).toEqual(expect.arrayContaining(['a', 'o', 'e', 'ba', 'ji', 'nü']))
  })

  it('cases 2-4 keep their own initial groups on simple finals', () => {
    const groups: Record<string, string[]> = {
      case2: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l'],
      case3: ['g', 'k', 'h', 'j', 'q', 'x'],
      case4: ['zh', 'ch', 'sh', 'r', 'z', 'c', 's']
    }
    for (const [id, initials] of Object.entries(groups)) {
      const bases = caseBases(id as CaseId)
      for (const base of bases) {
        expect(initials, `${id} ${base}`).toContain(first(base).initial)
        expect(SIMPLE.has(first(base).final), `${id} ${base}`).toBe(true)
        expect(first(base).whole, `${id} ${base}`).toBe(false)
      }
    }
    expect(caseBases('case3')).toContain('ju')
    expect(caseBases('case4')).not.toContain('zhi')
  })

  it('case 5 covers compound finals including triple compounds', () => {
    const bases = caseBases('case5')
    for (const base of bases) {
      expect(COMPOUND.has(first(base).final), base).toBe(true)
      expect(first(base).whole, base).toBe(false)
    }
    expect(bases).toEqual(expect.arrayContaining(['bai', 'jia', 'chua', 'shei']))
  })

  it('case 6 covers nasal finals including triple nasals', () => {
    const bases = caseBases('case6')
    for (const base of bases) {
      expect(NASAL.has(first(base).final), base).toBe(true)
      expect(first(base).whole, base).toBe(false)
    }
    expect(bases).toEqual(expect.arrayContaining(['ban', 'jian', 'guang', 'jiong']))
  })

  it('covers every base with the three final groups or the whole special', () => {
    const covered = new Set([
      ...caseBases('case1'),
      ...caseBases('case5'),
      ...caseBases('case6'),
      ...caseBases('special_b')
    ])
    for (const base of BASES) {
      expect(covered.has(base), base).toBe(true)
    }
  })

  it('keeps the specials focused', () => {
    expect(caseBases('special_b').slice().sort()).toEqual(WHOLE_SYLLABLES.slice().sort())

    for (const base of caseBases('special_c')) {
      const syllable = first(base)
      expect(syllable.zeroInitial || syllable.triple, base).toBe(true)
      expect(syllable.whole, base).toBe(false)
    }

    expect(caseBases('special_a').length).toBeGreaterThan(100)
    for (const base of caseBases('special_a')) {
      expect(first(base).whole, base).toBe(false)
    }
  })
})

describe('case unlock', () => {
  it('unlocks the first case by default', () => {
    expect(isCaseUnlocked('case1', {})).toBe(true)
    expect(isCaseUnlocked('case2', {})).toBe(false)
  })

  it('unlocks the next main case after at least one star', () => {
    expect(isCaseUnlocked('case2', { case1: 0 })).toBe(false)
    expect(isCaseUnlocked('case2', { case1: 1 })).toBe(true)
    expect(isCaseUnlocked('case3', { case1: 3 })).toBe(false)
    expect(isCaseUnlocked('case3', { case1: 3, case2: 2 })).toBe(true)
  })

  it('gates specials behind their main cases', () => {
    expect(isCaseUnlocked('special_a', { case1: 3, case2: 3, case3: 3 })).toBe(false)
    expect(isCaseUnlocked('special_a', { case4: 1 })).toBe(true)
    expect(isCaseUnlocked('special_b', { case2: 1 })).toBe(true)
    expect(isCaseUnlocked('special_c', { case5: 3 })).toBe(false)
    expect(isCaseUnlocked('special_c', { case6: 1 })).toBe(true)
  })
})
