import { describe, expect, it } from 'vitest'
import type { Attempt } from './progress'
import { speedDistribution } from './mastery-distribution'

function attempt(overrides: Partial<Attempt> = {}): Attempt {
  return {
    ts: 1,
    level: 1,
    syllableId: 's1',
    base: 'ma',
    initial: 'm',
    final: 'a',
    tone: 1,
    chosenTone: 1,
    correctFirstTry: true,
    hintUsed: false,
    ...overrides
  }
}

describe('mastery-distribution.speedDistribution', () => {
  it('counts all 4 bins + unknown', () => {
    const attempts = [
      attempt({ attemptsUsed: 1, correctFirstTry: true }),
      attempt({ attemptsUsed: 2, correctFirstTry: false }),
      attempt({ attemptsUsed: 3, correctFirstTry: false }),
      attempt({ attemptsUsed: 4, correctFirstTry: false }),
      attempt({}), // 旧数据无 attemptsUsed → unknown
    ]
    const dist = speedDistribution(attempts)
    expect(dist).toEqual({
      first: 1,
      second: 1,
      third: 1,
      revealed: 1,
      unknown: 1,
      total: 5
    })
  })

  it('uses the last N attempts (window default 500)', () => {
    const attempts = Array.from({ length: 505 }, (_, i) =>
      attempt({ ts: i, attemptsUsed: 1 })
    )
    const dist = speedDistribution(attempts) // default window=500
    expect(dist.total).toBe(500)
    expect(dist.first).toBe(500)
  })

  it('respects a custom window smaller than the array length', () => {
    const attempts = [
      attempt({ ts: 1, attemptsUsed: 4 }),
      attempt({ ts: 2, attemptsUsed: 1 }),
      attempt({ ts: 3, attemptsUsed: 1 }),
      attempt({ ts: 4, attemptsUsed: 1 }),
      attempt({ ts: 5, attemptsUsed: 1 }),
    ]
    const dist = speedDistribution(attempts, 3)
    expect(dist.total).toBe(3)
    expect(dist.first).toBe(3)
    expect(dist.revealed).toBe(0)
  })

  it('window takes the most recent attempts (highest ts)', () => {
    const attempts = [
      attempt({ ts: 1, attemptsUsed: 4 }), // oldest → excluded by window=3
      attempt({ ts: 2, attemptsUsed: 4 }), // excluded
      attempt({ ts: 3, attemptsUsed: 1 }), // included
      attempt({ ts: 4, attemptsUsed: 1 }), // included
      attempt({ ts: 5, attemptsUsed: 1 }), // included
    ]
    const dist = speedDistribution(attempts, 3)
    expect(dist.first).toBe(3)
    expect(dist.revealed).toBe(0)
  })

  it('returns all zeros for empty input', () => {
    expect(speedDistribution([])).toEqual({
      first: 0, second: 0, third: 0, revealed: 0, unknown: 0, total: 0
    })
  })

  it('window larger than array just uses the whole array', () => {
    const attempts = [
      attempt({ ts: 1, attemptsUsed: 1 }),
      attempt({ ts: 2, attemptsUsed: 2 }),
    ]
    const dist = speedDistribution(attempts, 100)
    expect(dist.total).toBe(2)
    expect(dist.first).toBe(1)
    expect(dist.second).toBe(1)
  })

  it('unknown excludes attempts without attemptsUsed field', () => {
    const attempts = [
      attempt({}),
      attempt({}),
      attempt({ attemptsUsed: 1 }),
    ]
    const dist = speedDistribution(attempts)
    expect(dist.unknown).toBe(2)
    expect(dist.first).toBe(1)
    expect(dist.total).toBe(3)
  })
})
