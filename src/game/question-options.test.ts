import { describe, expect, it } from 'vitest'
import { BY_BASE, INITIAL_OPTIONS, SYLLABLES, type Syllable } from '../data/syllables'
import {
  CONFUSABLE_INITIALS,
  hardInitialOptions,
  pickOptions,
  shuffle,
  spellOptionsFor,
  toneOptionsFor
} from './question-options'

// 纯叶子模块：只依赖 data + difficulty 类型，不 import progress / adaptive / screens。
// 这些测试锁定"选项构造"行为，保证从 adaptive.ts 抽出后行为不变。

function byBaseSorted(base: string, fallback?: Syllable): Syllable[] {
  const arr = BY_BASE.get(base) ?? (fallback ? [fallback] : [])
  return arr.slice().sort((a, b) => a.tone - b.tone)
}

describe('question-options.toneOptionsFor', () => {
  it('returns the base sorted by tone (original buildToneQuestion option expression)', () => {
    expect(toneOptionsFor('ma')).toEqual(byBaseSorted('ma'))
  })

  it('falls back to [fallback] when the base is unknown', () => {
    const target = { id: 'x1', base: 'x', tone: 1 } as Syllable
    expect(toneOptionsFor('does-not-exist', target)).toEqual(byBaseSorted('does-not-exist', target))
  })

  it('never mutates BY_BASE entries (returns a fresh array)', () => {
    const a = toneOptionsFor('ma')
    a.reverse()
    expect(toneOptionsFor('ma')).toEqual(byBaseSorted('ma'))
  })
})

describe('question-options.spellOptionsFor', () => {
  it('whole syllable -> wholeOptions(4) + toneOptions, no initial/final/medial', () => {
    const target = SYLLABLES.find((s) => s.whole)
    if (!target) throw new Error('整体认读音节缺失')
    const out = spellOptionsFor(target)
    expect(out.wholeOptions?.length).toBe(4)
    expect(out.wholeOptions).toContain(target.base)
    expect(out.toneOptions).toEqual([1, 2, 3, 4])
    expect(out.initialOptions).toBeUndefined()
    expect(out.finalOptions).toBeUndefined()
    expect(out.medialOptions).toBeUndefined()
  })

  it('triple syllable -> initial + medial + final + tone', () => {
    const target = SYLLABLES.find((s) => s.triple)
    if (!target) throw new Error('三拼音节缺失')
    const out = spellOptionsFor(target)
    expect(out.initialOptions).toContain(target.initial)
    expect(out.initialOptions?.length).toBeLessThanOrEqual(4)
    expect(out.medialOptions).toBeDefined()
    expect(out.finalOptions?.length).toBe(4)
    expect(out.finalOptions).toContain(target.finalPart)
    expect(out.toneOptions).toEqual([1, 2, 3, 4])
  })

  it('hard difficulty keeps the correct initial among <=4 confusable-aware options', () => {
    const target = BY_BASE.get('ba')?.find((s) => s.tone === 1)
    if (!target) throw new Error('ba1 缺失')
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const out = spellOptionsFor(target, diff)
      expect(out.initialOptions).toContain(target.initial)
      expect(out.initialOptions?.length).toBeLessThanOrEqual(4)
      expect(new Set(out.initialOptions).size).toBe(out.initialOptions?.length)
    }
    // hard 档选项来自 hardInitialOptions（含易混声母），与 easy 同集合口径（长度<=4、含正确）
    const hard = spellOptionsFor(target, 'hard')
    expect(hard.initialOptions).not.toEqual(hard.medialOptions)
  })
})

describe('question-options.pickOptions', () => {
  it('always contains the correct item, dedups, and caps at count', () => {
    const out = pickOptions('b', [...INITIAL_OPTIONS], 4)
    expect(out).toContain('b')
    expect(new Set(out).size).toBe(out.length)
    expect(out.length).toBeLessThanOrEqual(4)
  })
})

describe('question-options.hardInitialOptions', () => {
  it('includes the correct initial within 4 deduped options', () => {
    const out = hardInitialOptions('z')
    expect(out).toContain('z')
    expect(out.length).toBeLessThanOrEqual(4)
    expect(new Set(out).size).toBe(out.length)
  })

  it('pulls known confusables into the option pool for z', () => {
    // 多次采样后，z 的易混声母（zh / c）至少出现其一（CONFUSABLE_INITIALS.z）
    const seen = new Set<string>()
    for (let i = 0; i < 40; i += 1) {
      for (const option of hardInitialOptions('z')) seen.add(option)
    }
    expect(Array.from(seen)).toEqual(
      expect.arrayContaining(['z', ...CONFUSABLE_INITIALS.z])
    )
    expect(CONFUSABLE_INITIALS.z).toContain('zh')
  })
})

describe('question-options.shuffle', () => {
  it('preserves the multiset of items', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input)
    expect(out.slice().sort((a, b) => a - b)).toEqual(input)
  })

  it('does not mutate the input array', () => {
    const input = [1, 2, 3, 4]
    const snapshot = input.slice()
    shuffle(input)
    expect(input).toEqual(snapshot)
  })
})
