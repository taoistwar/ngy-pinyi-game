import { describe, expect, it } from 'vitest'
import { BY_BASE, type Syllable } from '../data/syllables'
import type { Attempt, MasteryState } from './progress'
import {
  activeMasteryCount,
  activeMasteryKeys,
  errorKeysForAttempt,
  registerRoundSettlements
} from './mastery'

// ─── helpers ───────────────────────────────────────────────────────────────

const ba1 = BY_BASE.get('ba')?.find((s) => s.tone === 1) as Syllable
const ba2 = BY_BASE.get('ba')?.find((s) => s.tone === 2) as Syllable
const jia1 = BY_BASE.get('jia')?.find((s) => s.tone === 1) as Syllable

function toneAttempt(overrides: Partial<Attempt> = {}): Attempt {
  return {
    ts: 1,
    level: 1,
    syllableId: ba1!.id,
    base: 'ba',
    initial: 'b',
    final: 'a',
    tone: 1,
    chosenTone: 2,
    wordId: undefined,
    difficulty: 'normal',
    correctFirstTry: false,
    hintUsed: true,
    attemptsUsed: 2,
    npcUsed: false,
    timedOut: false,
    ...overrides
  }
}

function wordAttempt(partIndex: number, firstTry: boolean, overrides: Partial<Attempt> = {}): Attempt {
  return {
    ts: 1,
    level: 2,
    syllableId: `word_w0_${partIndex}`,
    base: 'ma',
    initial: 'm',
    final: 'a',
    tone: 1,
    chosenTone: firstTry ? 1 : 3,
    wordId: 'w0',
    difficulty: 'normal',
    correctFirstTry: firstTry,
    hintUsed: !firstTry,
    attemptsUsed: firstTry ? 1 : 2,
    npcUsed: false,
    timedOut: false,
    ...overrides
  }
}

function spellAttempt(errorBlock: 'initial' | 'medial' | 'tone' | 'final' | 'whole', overrides: Partial<Attempt> = {}): Attempt {
  const target = jia1!
  const base = 'jia'
  const chosen: Partial<Attempt> = {}
  if (errorBlock === 'initial') chosen.chosenInitial = 'q' // wrong initial
  if (errorBlock === 'medial') chosen.chosenMedial = 'u' // wrong medial (jia's medial is i)
  if (errorBlock === 'tone') chosen.chosenTone = 2 // wrong tone
  if (errorBlock === 'final') chosen.chosenFinal = 'an' // wrong final (jia's finalPart is a)
  if (errorBlock === 'whole') chosen.chosenWhole = 'yan' // wrong whole base

  return {
    ts: 1,
    level: 3,
    syllableId: target.id,
    base,
    initial: target.initial,
    final: target.final,
    tone: target.tone,
    chosenTone: errorBlock === 'tone' ? 2 : target.tone,
    wordId: undefined,
    difficulty: 'normal',
    correctFirstTry: false,
    hintUsed: true,
    attemptsUsed: 2,
    npcUsed: false,
    timedOut: false,
    ...chosen,
    ...overrides
  }
}

function mastery() {
  return {} as MasteryState
}

// ─── errorKeysForAttempt ──────────────────────────────────────────────────

describe('mastery.errorKeysForAttempt', () => {
  it('generates base_tone_targetKey for a tone attempt with attemptsUsed >= 2', () => {
    expect(errorKeysForAttempt(toneAttempt())).toEqual(['ba_tone_1'])
  })

  it('generates word_key for wrong parts only (not first-try parts)', () => {
    const a = wordAttempt(0, true) // part 0 correct first try
    const b = wordAttempt(1, false) // part 1 wrong
    expect(errorKeysForAttempt(a)).toEqual([])
    expect(errorKeysForAttempt(b)).toEqual(['word_w0_1'])
  })

  it('generates base_spell_errorBlock for a spell attempt', () => {
    expect(errorKeysForAttempt(spellAttempt('medial'))).toEqual(['jia_spell_medial'])
    expect(errorKeysForAttempt(spellAttempt('initial'))).toEqual(['jia_spell_initial'])
  })

  it('no key when npcUsed is true', () => {
    expect(errorKeysForAttempt(toneAttempt({ npcUsed: true }))).toEqual([])
  })

  it('no key when timedOut is true', () => {
    expect(errorKeysForAttempt(toneAttempt({ timedOut: true }))).toEqual([])
  })

  it('no key when chosenTone === 0 (neutral tone not a valid target)', () => {
    expect(errorKeysForAttempt(toneAttempt({ chosenTone: 0 }))).toEqual([])
  })

  it('no key when attemptsUsed is undefined (old data)', () => {
    expect(errorKeysForAttempt(toneAttempt({ attemptsUsed: undefined }))).toEqual([])
  })

  it('no key when correctFirstTry is true and attemptsUsed is 1', () => {
    expect(errorKeysForAttempt(toneAttempt({ attemptsUsed: 1, correctFirstTry: true }))).toEqual([])
  })
})

// ─── registerRoundSettlements ─────────────────────────────────────────────

describe('mastery.registerRoundSettlements', () => {
  it('activates a key when a new error appears', () => {
    const result = registerRoundSettlements([toneAttempt()], mastery(), 5)
    expect(result.ba_tone_1?.state).toBe('active')
    expect(result.ba_tone_1?.lastErrorSession).toBe(5)
    expect(result.ba_tone_1?.firstTrySessions).toEqual([])
  })

  it('does NOT activate key when npcUsed/timedOut filter', () => {
    const result = registerRoundSettlements(
      [toneAttempt({ npcUsed: true }), toneAttempt({ timedOut: true })],
      mastery(),
      5
    )
    expect(result).toEqual({})
  })

  it('promotes firstTrySessions when the key is actually encountered and answered first-try', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [3], lastErrorSession: 3 }
    }
    const result = registerRoundSettlements(
      [toneAttempt({ attemptsUsed: 1, correctFirstTry: true, hintUsed: false })],
      existing,
      5
    )
    expect(result.ba_tone_1?.firstTrySessions).toEqual([3, 5])
  })

  it('does NOT promote firstTrySessions for keys not in this round', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [3], lastErrorSession: 3 },
      ma_tone_2: { state: 'active', firstTrySessions: [3], lastErrorSession: 3 }
    }
    const result = registerRoundSettlements(
      [toneAttempt({ attemptsUsed: 1, correctFirstTry: true, hintUsed: false, base: 'ba', syllableId: ba1!.id })],
      existing,
      5
    )
    // ba_tone_1 got promoted, ma_tone_2 did not (not in this round)
    expect(result.ba_tone_1?.firstTrySessions).toEqual([3, 5])
    expect(result.ma_tone_2?.firstTrySessions).toEqual([3])
  })

  it('resets firstTrySessions when the same key is encountered again with an error', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [3, 4], lastErrorSession: 2 }
    }
    // 本局 ba 又出错了
    const result = registerRoundSettlements([toneAttempt()], existing, 6)
    expect(result.ba_tone_1?.firstTrySessions).toEqual([])
    expect(result.ba_tone_1?.lastErrorSession).toBe(6)
  })

  it('per-key same-session aggregation: any error resets all corrects in same round', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [3], lastErrorSession: 3 }
    }
    // 同一局里 ba_tone_1 出了 2 次：1 次首答对 + 1 次答错 → 按 key 汇总，错优先
    const attempts: Attempt[] = [
      toneAttempt({ attemptsUsed: 1, correctFirstTry: true, hintUsed: false }), // first try
      toneAttempt({ attemptsUsed: 3, correctFirstTry: false }) // wrong later
    ]
    const result = registerRoundSettlements(attempts, existing, 7)
    expect(result.ba_tone_1?.firstTrySessions).toEqual([])
    expect(result.ba_tone_1?.lastErrorSession).toBe(7)
  })

  it('promotes to learned when firstTrySessions reaches 3', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [3, 4], lastErrorSession: 1 }
    }
    const result = registerRoundSettlements(
      [toneAttempt({ attemptsUsed: 1, correctFirstTry: true, hintUsed: false })],
      existing,
      6
    )
    expect(result.ba_tone_1?.state).toBe('learned')
  })

  it('re-activates a learned key when error appears again', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'learned', firstTrySessions: [1, 2, 3], lastErrorSession: 0 }
    }
    const result = registerRoundSettlements([toneAttempt()], existing, 5)
    expect(result.ba_tone_1?.state).toBe('active')
    expect(result.ba_tone_1?.firstTrySessions).toEqual([])
  })

  it('keeps firstTrySessions trimmed to last 3 (ascending)', () => {
    const existing: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [1, 2, 3, 4], lastErrorSession: 0 }
    }
    const result = registerRoundSettlements(
      [toneAttempt({ attemptsUsed: 1, correctFirstTry: true, hintUsed: false })],
      existing,
      5
    )
    expect(result.ba_tone_1?.firstTrySessions).toEqual([3, 4, 5])
  })
})

// ─── activeMasteryCount / activeMasteryKeys ───────────────────────────────

describe('mastery.activeMasteryCount / activeMasteryKeys', () => {
  it('counts only active keys', () => {
    const state: MasteryState = {
      a: { state: 'active', firstTrySessions: [], lastErrorSession: 1 },
      b: { state: 'learned', firstTrySessions: [1, 2, 3], lastErrorSession: 0 },
      c: { state: 'active', firstTrySessions: [], lastErrorSession: 2 }
    }
    expect(activeMasteryCount(state)).toBe(2)
    expect(activeMasteryKeys(state)).toEqual(['a', 'c'])
  })

  it('returns 0 for empty state', () => {
    expect(activeMasteryCount({})).toBe(0)
  })
})
