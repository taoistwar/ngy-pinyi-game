import { describe, expect, it } from 'vitest'
import type { Attempt } from './progress'
import { accuracy, computeReport, starsFor, toneName } from './report'

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    ts: 0,
    level: 1,
    syllableId: 'x_1',
    base: 'x',
    initial: 'x',
    final: 'a',
    tone: 1,
    chosenTone: 1,
    correctFirstTry: true,
    hintUsed: false,
    ...overrides
  }
}

const ATTEMPTS: Attempt[] = [
  attempt({ initial: 'b', final: 'a', tone: 1, chosenTone: 4, correctFirstTry: false }),
  attempt({ level: 2, initial: 'b', final: 'an', tone: 1, chosenTone: 2, correctFirstTry: false }),
  attempt({ initial: 'm', final: 'a', tone: 2, chosenTone: 3, correctFirstTry: false }),
  attempt({ initial: '', final: 'en', tone: 3, chosenTone: 3, correctFirstTry: false }),
  attempt({ initial: 'l', final: 'ü', tone: 4, chosenTone: 4 }),
  attempt({ initial: 'm', final: 'a', tone: 0, chosenTone: 0 })
]

describe('accuracy', () => {
  it('handles an empty history', () => {
    expect(accuracy([])).toEqual({ total: 0, correct: 0, rate: 0 })
  })

  it('counts first-try correctness', () => {
    expect(accuracy(ATTEMPTS)).toEqual({ total: 6, correct: 2, rate: 2 / 6 })
  })
})

describe('computeReport', () => {
  it('returns empty sections for an empty history', () => {
    const report = computeReport([])
    expect(report).toEqual({
      total: 0,
      correct: 0,
      rate: 0,
      byTone: [],
      topInitials: [],
      topFinals: [],
      confusions: []
    })
  })

  it('aggregates by tone, initial, final and confusion pair', () => {
    const report = computeReport(ATTEMPTS)

    expect(report.total).toBe(6)
    expect(report.correct).toBe(2)
    expect(report.byTone).toEqual([
      { tone: 1, total: 2, correct: 0 },
      { tone: 2, total: 1, correct: 0 },
      { tone: 3, total: 1, correct: 0 },
      { tone: 4, total: 1, correct: 1 },
      { tone: 0, total: 1, correct: 1 }
    ])
    expect(report.topInitials).toEqual([
      { key: 'b', total: 2, wrong: 2 },
      { key: 'm', total: 2, wrong: 1 },
      { key: '零声母', total: 1, wrong: 1 }
    ])
    expect(report.topFinals).toEqual([
      { key: 'a', total: 3, wrong: 2 },
      { key: 'an', total: 1, wrong: 1 },
      { key: 'en', total: 1, wrong: 1 }
    ])
    expect(report.confusions).toEqual([
      { target: 1, chosen: 4, count: 1 },
      { target: 2, chosen: 3, count: 1 }
    ])
  })

  it('only records tone confusions from single-syllable rounds', () => {
    const report = computeReport([
      attempt({ level: 1, tone: 2, chosenTone: 3, correctFirstTry: false }),
      attempt({ level: 3, tone: 2, chosenTone: 4, correctFirstTry: false }),
      attempt({ level: 2, tone: 2, chosenTone: 1, correctFirstTry: false }),
      attempt({ level: 1, tone: 3, chosenTone: 3 })
    ])

    expect(report.confusions).toEqual([{ target: 2, chosen: 3, count: 1 }])
  })

  it('caps each ranking at five entries', () => {
    const attempts = Array.from({ length: 8 }, (_, index) =>
      attempt({
        initial: `i${index}`,
        final: `f${index}`,
        tone: 1,
        chosenTone: 2,
        correctFirstTry: false
      })
    )

    const report = computeReport(attempts)
    expect(report.topInitials).toHaveLength(5)
    expect(report.topFinals).toHaveLength(5)
    expect(report.confusions).toHaveLength(1)
  })
})

describe('starsFor', () => {
  it('uses inclusive thresholds', () => {
    expect(starsFor(0.9)).toBe(3)
    expect(starsFor(0.899)).toBe(2)
    expect(starsFor(0.7)).toBe(2)
    expect(starsFor(0.699)).toBe(1)
    expect(starsFor(0.5)).toBe(1)
    expect(starsFor(0.499)).toBe(0)
    expect(starsFor(0)).toBe(0)
  })
})

describe('toneName', () => {
  it('falls back for unknown tones', () => {
    expect(toneName(0)).toBe('轻声')
    expect(toneName(3)).toBe('三声')
    expect(toneName(9)).toBe('9声')
  })
})
