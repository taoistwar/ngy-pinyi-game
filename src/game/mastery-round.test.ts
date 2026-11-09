import { afterEach, describe, expect, it, vi } from 'vitest'
import { BY_BASE } from '../data/syllables'
import { WORDS } from '../data/words'
import type { MasteryState, Progress } from './progress'
import { buildMasteryRound, masteryQuestionFor } from './mastery-round'
import type { Question } from './question-options'

function targetBase(q: Question): string {
  return 'target' in q ? q.target.base : q.word.parts[0]?.base ?? q.word.id
}

function progressOverride(overrides: Partial<Progress> = {}): Progress {
  return { attempts: [], ...overrides } as unknown as Progress
}

function active(entry: { firstTrySessions?: number[]; lastErrorSession?: number }): MasteryState {
  return {
    key: {
      state: 'active',
      firstTrySessions: entry.firstTrySessions ?? [],
      lastErrorSession: entry.lastErrorSession ?? 1
    }
  }
}

afterEach(() => vi.useRealTimers() && vi.restoreAllMocks())

describe('mastery-round.masteryQuestionFor', () => {
  it('tone key -> tone question targeting that base+tone', () => {
    const q = masteryQuestionFor('ba_tone_3')
    expect(q?.kind).toBe('tone')
    if (q?.kind === 'tone') {
      expect(q.target.base).toBe('ba')
      expect(q.target.tone).toBe(3)
      expect(q.options.map((s) => s.base)).toEqual(['ba', 'ba', 'ba', 'ba'])
    }
  })

  it('word key -> tone question for that specific part', () => {
    const word = WORDS.find((w) => w.parts.length >= 2 && w.parts[1].tone !== 0)
    if (!word) throw new Error('测试词缺失')
    const i = 1
    const q = masteryQuestionFor(`word_${word.id}_${i}`)
    expect(q?.kind).toBe('tone')
    if (q?.kind === 'tone') {
      expect(q.target.base).toBe(word.parts[i].base)
      expect(q.target.tone).toBe(word.parts[i].tone)
    }
  })

  it('spell key -> spell question for that base', () => {
    const q = masteryQuestionFor('jia_spell_medial')
    expect(q?.kind).toBe('spell')
    if (q?.kind === 'spell') {
      expect(q.target.base).toBe('jia')
      expect(q.toneOptions).toEqual([1, 2, 3, 4])
    }
  })

  it('unknown base -> null', () => {
    expect(masteryQuestionFor('zzzz_tone_1')).toBeNull()
    expect(masteryQuestionFor('word_nope_0')).toBeNull()
  })
})

describe('mastery-round.buildMasteryRound', () => {
  it('returns [] when the active pool is empty', () => {
    const learned: MasteryState = { a: { state: 'learned', firstTrySessions: [1, 2, 3], lastErrorSession: 0 } }
    expect(buildMasteryRound(learned, 10, progressOverride())).toEqual([])
  })

  it('returns exactly count questions from the active pool (deterministic with random=0)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const pool: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 1 },
      ma_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 2 },
      jia_spell_medial: { state: 'active', firstTrySessions: [], lastErrorSession: 3 },
      word_mama_1: { state: 'active', firstTrySessions: [], lastErrorSession: 4 },
      guo_tone_3: { state: 'active', firstTrySessions: [], lastErrorSession: 5 }
    }
    const qs = buildMasteryRound(pool, 5, progressOverride())
    expect(qs).toHaveLength(5)
    for (const q of qs) expect(['tone', 'word', 'spell']).toContain(q.kind)
  })

  it('never emits a target base outside the active pool', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const pool: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 1 },
      ma_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 2 },
      jia_spell_medial: { state: 'active', firstTrySessions: [], lastErrorSession: 3 },
      ba_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 4 },
      ma_tone_3: { state: 'active', firstTrySessions: [], lastErrorSession: 5 },
      ba_tone_4: { state: 'active', firstTrySessions: [], lastErrorSession: 6 },
      ma_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 7 },
      jia_spell_initial: { state: 'active', firstTrySessions: [], lastErrorSession: 8 },
      ba_tone_3: { state: 'active', firstTrySessions: [], lastErrorSession: 9 },
      ma_tone_4: { state: 'active', firstTrySessions: [], lastErrorSession: 10 }
    }
    const poolBases = new Set(['ba', 'ma', 'jia'])
    const qs = buildMasteryRound(pool, 10, progressOverride())
    expect(qs).toHaveLength(10)
    for (const q of qs) {
      expect(poolBases.has(targetBase(q))).toBe(true)
    }
  })

  it('tops up with adjacent-tone questions when the pool is smaller than count', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const pool: MasteryState = {
      ba_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 1 },
      ba_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 2 },
      ba_tone_3: { state: 'active', firstTrySessions: [], lastErrorSession: 3 },
      ma_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 4 },
      ma_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 5 },
      ma_tone_3: { state: 'active', firstTrySessions: [], lastErrorSession: 6 }
    }
    const qs = buildMasteryRound(pool, 10, progressOverride())
    expect(qs).toHaveLength(10)
    for (const q of qs) expect(['ba', 'ma']).toContain(targetBase(q))
  })

  it('weights more-recent / heavier errors (deterministic with random=0 picks first by weight order)', () => {
    // 权重 = severity × (lastErrorSession + 1)；random=0 必选权重最高的第 0 项
    // 构造：jia_spell_medial 最近（session 9）+ 全错(attemptsUsed 4) → 最高权重
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const progress = progressOverride({
      attempts: [
        {
          ts: 1,
          level: 3,
          syllableId: 'x',
          base: 'jia',
          initial: 'j',
          final: 'a',
          tone: 1,
          chosenTone: 1,
          correctFirstTry: false,
          hintUsed: true,
          attemptsUsed: 4,
          chosenMedial: 'u'
        }
      ]
    })
    const pool: MasteryState = {
      jia_spell_medial: { state: 'active', firstTrySessions: [], lastErrorSession: 9 },
      ba_tone_1: { state: 'active', firstTrySessions: [], lastErrorSession: 1 }
    }
    const qs = buildMasteryRound(pool, 1, progress)
    expect(qs).toHaveLength(1)
    expect(qs[0].kind).toBe('spell')
    if (qs[0].kind === 'spell') expect(qs[0].target.base).toBe('jia')
  })
})
