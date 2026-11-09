import { describe, expect, it } from 'vitest'
import { BY_BASE, type Syllable } from '../data/syllables'
import type { Tone } from './tone'
import {
  correctSpellSelection,
  emptySpellSelection,
  spellComplete,
  spellCorrect,
  spellErrorType,
  spellText,
  type SpellSelection
} from './spell'

function syllable(base: string, tone: Tone): Syllable {
  const found = BY_BASE.get(base)?.find((item) => item.tone === tone)
  if (!found) throw new Error(`missing syllable ${base}${tone}`)
  return found
}

function selection(overrides: Partial<SpellSelection>): SpellSelection {
  return { ...emptySpellSelection(), ...overrides }
}

describe('emptySpellSelection', () => {
  it('starts with every slot empty', () => {
    expect(emptySpellSelection()).toEqual({
      initial: null,
      medial: null,
      final: null,
      tone: null,
      whole: null
    })
  })
})

describe('single syllable', () => {
  const target = syllable('ma', 2)

  it('is incomplete until initial, final and tone are chosen', () => {
    expect(spellComplete(emptySpellSelection(), target)).toBe(false)
    expect(spellComplete(selection({ tone: 2 }), target)).toBe(false)
    expect(spellComplete(selection({ initial: 'm', tone: 2 }), target)).toBe(false)
    expect(spellComplete(selection({ initial: 'm', final: 'a' }), target)).toBe(false)
    expect(spellComplete(selection({ initial: 'm', final: 'a', tone: 2 }), target)).toBe(true)
  })

  it('builds a tone-marked preview', () => {
    expect(spellText(selection({ initial: 'm', final: 'a', tone: 2 }), target)).toBe('má')
    expect(spellText(selection({ initial: 'm', final: 'a' }), target)).toBeNull()
  })

  it('accepts only the exact initial, final and tone', () => {
    expect(spellCorrect(correctSpellSelection(target), target)).toBe(true)
    expect(spellCorrect(selection({ initial: 'n', final: 'a', tone: 2 }), target)).toBe(false)
    expect(spellCorrect(selection({ initial: 'm', final: 'o', tone: 2 }), target)).toBe(false)
    expect(spellCorrect(selection({ initial: 'm', final: 'a', tone: 3 }), target)).toBe(false)
  })

  it('reports the first mismatching slot', () => {
    expect(spellErrorType(selection({ initial: 'n', final: 'a', tone: 2 }), target)).toBe('initial')
    expect(spellErrorType(selection({ initial: 'm', final: 'o', tone: 2 }), target)).toBe('final')
    expect(spellErrorType(selection({ initial: 'm', final: 'a', tone: 3 }), target)).toBe('tone')
  })
})

describe('j/q/x + ü', () => {
  const target = syllable('ju', 1)

  it('keeps ü inside the model but writes u after j/q/x', () => {
    expect(target.final).toBe('ü')
    expect(spellText(correctSpellSelection(target), target)).toBe('jū')
    expect(spellCorrect(correctSpellSelection(target), target)).toBe(true)
    expect(spellCorrect(selection({ initial: 'j', final: 'u', tone: 1 }), target)).toBe(false)
  })
})

describe('triple syllable', () => {
  const target = syllable('jia', 1)

  it('requires the medial', () => {
    expect(target.triple).toBe(true)
    expect(spellComplete(selection({ initial: 'j', final: 'a', tone: 1 }), target)).toBe(false)
    expect(
      spellComplete(selection({ initial: 'j', medial: 'i', final: 'a', tone: 1 }), target)
    ).toBe(true)
  })

  it('joins medial and final before marking the tone', () => {
    expect(spellText(correctSpellSelection(target), target)).toBe('jiā')
    expect(spellCorrect(correctSpellSelection(target), target)).toBe(true)
    expect(
      spellCorrect(selection({ initial: 'j', medial: 'u', final: 'a', tone: 1 }), target)
    ).toBe(false)
  })

  it('reports medial as the first mismatching slot (priority initial > medial > tone > final)', () => {
    // 介母错，其余对
    expect(spellErrorType(selection({ initial: 'j', medial: 'u', final: 'a', tone: 1 }), target)).toBe(
      'medial'
    )
    // 声母 + 介母都错 → 声母优先
    expect(
      spellErrorType(selection({ initial: 'q', medial: 'u', final: 'a', tone: 1 }), target)
    ).toBe('initial')
    // 介母 + 声调都错 → 介母优先于声调
    expect(
      spellErrorType(selection({ initial: 'j', medial: 'u', final: 'a', tone: 3 }), target)
    ).toBe('medial')
    // 只有声调错（介母对）→ 声调
    expect(
      spellErrorType(selection({ initial: 'j', medial: 'i', final: 'a', tone: 3 }), target)
    ).toBe('tone')
  })
})

describe('whole syllable', () => {
  const target = syllable('yin', 3)

  it('uses the whole card instead of initial and final', () => {
    const correct = correctSpellSelection(target)
    expect(correct).toEqual({
      initial: null,
      medial: null,
      final: null,
      tone: 3,
      whole: 'yin'
    })
    expect(spellComplete(correct, target)).toBe(true)
    expect(spellText(correct, target)).toBe('yǐn')
  })

  it('still requires the right tone', () => {
    const wrongTone = selection({ whole: 'yin', tone: 1 })
    expect(spellCorrect(wrongTone, target)).toBe(false)
    expect(spellErrorType(wrongTone, target)).toBe('tone')
    expect(spellErrorType(selection({ whole: 'ying', tone: 3 }), target)).toBe('whole')
  })
})
