import { afterEach, describe, expect, it, vi } from 'vitest'
import { BY_BASE } from '../data/syllables'
import type { ToneQuestion } from './adaptive'
import { rulesFor } from './difficulty'
import { computeReport } from './report'
import { errorKeysForAttempt, registerRoundSettlements } from './mastery'
import { speedDistribution } from './mastery-distribution'
import { markTone, TONE_NAMES } from './tone'
import {
  MOLE_CARD_COUNT,
  MOLE_HOLES,
  MOLE_TURNS,
  molePace,
  moleRecord,
  moleScore,
  moleTurn,
  moleVerdict
} from './mole'

const group = BY_BASE.get('ma')
if (!group) throw new Error('missing ma')
const question: ToneQuestion = { kind: 'tone', target: group[1], options: group }

afterEach(() => {
  vi.useRealTimers()
})

describe('molePace', () => {
  it('gives every difficulty its own popping window and speech rate', () => {
    const easy = molePace('easy')
    const normal = molePace('normal')
    const hard = molePace('hard')

    expect(easy.upMs).toBeGreaterThan(normal.upMs)
    expect(normal.upMs).toBeGreaterThan(hard.upMs)
    expect(easy.speechRate).toBe(rulesFor('easy').speechRate)
    expect(normal.speechRate).toBe(rulesFor('normal').speechRate)
    expect(hard.speechRate).toBe(rulesFor('hard').speechRate)
  })

  it('falls back to the normal pace for a missing or unknown difficulty', () => {
    expect(molePace(undefined)).toEqual(molePace('normal'))
    expect(molePace('wild' as never)).toEqual(molePace('normal'))
  })
})

describe('moleTurn', () => {
  it('pops the target together with distractors taken from the real question', () => {
    const turn = moleTurn(question, 0, () => 0)

    expect(turn.index).toBe(0)
    expect(turn.cards).toHaveLength(MOLE_CARD_COUNT)
    expect(turn.cards.map((card) => card.tone)).toContain(turn.target.tone)
    expect(turn.target.syllable).toBe(question.target)
    for (const card of turn.cards) {
      expect(question.options).toContain(card.syllable)
      expect(card.base).toBe(question.target.base)
      expect(card.pinyin).toBe(markTone(card.base, card.tone))
      expect(card.syllable.pinyin).toBe(card.pinyin)
    }
  })

  it('shows one mole per tone so the child has to listen', () => {
    const turn = moleTurn(question, 3, () => 0.6)
    const tones = turn.cards.map((card) => card.tone)
    expect(new Set(tones).size).toBe(tones.length)
  })

  it('keeps every hole unique and inside the board', () => {
    const turn = moleTurn(question, 2, () => 0.5)
    const holes = turn.cards.map((card) => card.hole)
    expect(new Set(holes).size).toBe(holes.length)
    for (const hole of holes) {
      expect(hole).toBeGreaterThanOrEqual(0)
      expect(hole).toBeLessThan(MOLE_HOLES)
    }
  })

  it('lets the injected random decide which holes pop', () => {
    const first = moleTurn(question, 0, () => 0).cards.map((card) => card.hole)
    const second = moleTurn(question, 0, () => 0.9).cards.map((card) => card.hole)
    expect(second).not.toEqual(first)
    expect(moleTurn(question, 0, () => 0).cards.map((card) => card.hole)).toEqual(first)
  })

  it('never invents a tone that the syllable does not have', () => {
    const single: ToneQuestion = { kind: 'tone', target: group[0], options: [group[0]] }
    const turn = moleTurn(single, 0, () => 0.5)
    expect(turn.cards).toHaveLength(1)
    expect(turn.target.tone).toBe(group[0].tone)
  })
})

describe('moleScore', () => {
  it('rewards a hit and grows with the streak but stays capped', () => {
    expect(moleScore(0)).toBe(5)
    expect(moleScore(1)).toBe(6)
    expect(moleScore(4)).toBe(9)
    expect(moleScore(20)).toBe(10)
  })

  it('never goes negative for bad input', () => {
    expect(moleScore(-3)).toBe(5)
    expect(moleScore(Number.NaN)).toBe(5)
  })
})

describe('moleVerdict', () => {
  it('praises a clean run', () => {
    const verdict = moleVerdict(MOLE_TURNS, MOLE_TURNS)
    expect(verdict.title).toBe('金牌侦探')
    expect(verdict.line).toContain('每只都没跑掉')
  })

  it('encourages a partial run without any failure wording', () => {
    const verdict = moleVerdict(5, MOLE_TURNS)
    expect(verdict.title).toBe('熟练侦探')
    expect(verdict.line).not.toMatch('失败')
    expect(verdict.line).toContain('再玩一局')
  })

  it('welcomes a run with no hits', () => {
    const verdict = moleVerdict(0, MOLE_TURNS)
    expect(verdict.title).toBe('见习侦探')
    expect(verdict.line).toContain('先听')
  })

  it('falls back when the turn count is not usable', () => {
    expect(moleVerdict(3, 0).title).toBe('见习侦探')
  })
})

describe('moleRecord', () => {
  it('writes a first-try hit as a level 1 attempt the adaptive pool can read', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-09T10:00:00Z'))

    const { attempt, result } = moleRecord({
      target: question.target,
      chosenTone: null,
      hit: true,
      escaped: false,
      points: 6,
      difficulty: 'hard'
    })

    expect(attempt).toEqual({
      ts: Date.now(),
      level: 1,
      syllableId: question.target.id,
      base: question.target.base,
      initial: question.target.initial,
      final: question.target.final,
      tone: question.target.tone,
      chosenTone: question.target.tone,
      difficulty: 'hard',
      correctFirstTry: true,
      hintUsed: false,
      attemptsUsed: 1,
      npcUsed: false,
      timedOut: false
    })
    expect(result).toEqual({
      id: question.target.id,
      label: question.target.pinyin,
      expected: TONE_NAMES[question.target.tone],
      chosen: TONE_NAMES[question.target.tone],
      correct: true,
      points: 6
    })
  })

  it('keeps the wrong tone as the choice when the child tapped a duck first', () => {
    const wrong = group[0].tone
    const { attempt, result } = moleRecord({
      target: question.target,
      chosenTone: wrong,
      hit: true,
      escaped: false,
      points: 5,
      difficulty: 'normal'
    })

    expect(attempt.correctFirstTry).toBe(false)
    expect(attempt.hintUsed).toBe(true)
    expect(attempt.chosenTone).toBe(wrong)
    expect(result.correct).toBe(false)
    expect(result.chosen).toBe(TONE_NAMES[wrong])
    expect(result.points).toBe(5)
  })

  it('does not blame a tone when the mole escaped untouched', () => {
    const { attempt, result } = moleRecord({
      target: question.target,
      chosenTone: null,
      hit: false,
      escaped: true,
      points: 0
    })

    expect(attempt.correctFirstTry).toBe(false)
    expect(attempt.hintUsed).toBe(true)
    expect(attempt.chosenTone).toBe(question.target.tone)
    expect(attempt.difficulty).toBeUndefined()
    expect(result.correct).toBe(false)
    expect(result.timedOut).toBe(true)
    expect(result.chosen).toBe('没敲中')
    expect(result.points).toBe(0)
  })

  it('still reports the tapped tone when the mole escaped after a wrong tap', () => {
    const wrong = group[3].tone
    const { attempt, result } = moleRecord({
      target: question.target,
      chosenTone: wrong,
      hit: false,
      escaped: true,
      points: 0
    })

    expect(attempt.chosenTone).toBe(wrong)
    expect(result.chosen).toBe(TONE_NAMES[wrong])
    expect(result.timedOut).toBe(true)
  })

  it('feeds the parent report: a clean hit counts as correct, a wrong tap as a confusion', () => {
    const clean = moleRecord({
      target: question.target,
      chosenTone: null,
      hit: true,
      escaped: false,
      points: 5
    })
    const wrong = moleRecord({
      target: group[2],
      chosenTone: group[0].tone,
      hit: false,
      escaped: true,
      points: 0
    })
    const report = computeReport([clean.attempt, wrong.attempt])

    expect(report.total).toBe(2)
    expect(report.correct).toBe(1)
    expect(report.confusions).toEqual([
      { target: group[2].tone, chosen: group[0].tone, count: 1 }
    ])
  })

  it('counts each wrong tap as one attempt used, up to the two distractors', () => {
    const one = moleRecord({
      target: question.target,
      chosenTone: group[0].tone,
      wrongTaps: 1,
      hit: true,
      escaped: false,
      points: 5
    })
    const two = moleRecord({
      target: question.target,
      chosenTone: group[0].tone,
      wrongTaps: 2,
      hit: true,
      escaped: false,
      points: 5
    })

    expect(one.attempt.attemptsUsed).toBe(2)
    expect(two.attempt.attemptsUsed).toBe(3)
    expect(one.attempt.correctFirstTry).toBe(false)
    expect(two.attempt.correctFirstTry).toBe(false)
    expect(one.attempt.npcUsed).toBe(false)
    expect(one.attempt.timedOut).toBe(false)
  })

  it('marks an escape as timed out and never as a hint', () => {
    const { attempt } = moleRecord({
      target: question.target,
      chosenTone: null,
      hit: false,
      escaped: true,
      points: 0
    })

    expect(attempt.attemptsUsed).toBe(4)
    expect(attempt.timedOut).toBe(true)
    expect(attempt.npcUsed).toBe(false)
  })

  it('registers a wrong tap in the personal error pool and lets a clean hit promote it', () => {
    const wrongTap = moleRecord({
      target: question.target,
      chosenTone: group[0].tone,
      wrongTaps: 1,
      hit: true,
      escaped: false,
      points: 5
    }).attempt
    const key = `ma_tone_${question.target.tone}`

    expect(errorKeysForAttempt(wrongTap)).toEqual([key])

    let mastery = registerRoundSettlements([wrongTap], {}, 1)
    expect(mastery[key]).toEqual({ state: 'active', firstTrySessions: [], lastErrorSession: 1 })

    const cleanHit = moleRecord({
      target: question.target,
      chosenTone: null,
      hit: true,
      escaped: false,
      points: 5
    }).attempt
    expect(errorKeysForAttempt(cleanHit)).toEqual([])

    mastery = registerRoundSettlements([cleanHit], mastery, 2)
    mastery = registerRoundSettlements([cleanHit], mastery, 3)
    expect(mastery[key].state).toBe('active')
    mastery = registerRoundSettlements([cleanHit], mastery, 4)
    expect(mastery[key].state).toBe('learned')
  })

  it('keeps an escaped mole out of the error pool', () => {
    const escaped = moleRecord({
      target: question.target,
      chosenTone: group[0].tone,
      wrongTaps: 1,
      hit: false,
      escaped: true,
      points: 0
    }).attempt

    expect(errorKeysForAttempt(escaped)).toEqual([])
    expect(registerRoundSettlements([escaped], {}, 1)).toEqual({})
  })

  it('lands in the speed buckets instead of the pre-upgrade unknown bucket', () => {
    const outcomes = [
      moleRecord({ target: question.target, chosenTone: null, hit: true, escaped: false, points: 5 }),
      moleRecord({
        target: question.target,
        chosenTone: group[0].tone,
        wrongTaps: 1,
        hit: true,
        escaped: false,
        points: 5
      }),
      moleRecord({ target: question.target, chosenTone: null, hit: false, escaped: true, points: 0 })
    ].map((item) => item.attempt)

    expect(speedDistribution(outcomes)).toEqual({
      first: 1,
      second: 1,
      third: 0,
      revealed: 1,
      unknown: 0,
      total: 3
    })
  })
})