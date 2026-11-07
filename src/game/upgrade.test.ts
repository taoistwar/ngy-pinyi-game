import { describe, expect, it } from 'vitest'
import type { Difficulty } from './difficulty'
import type { Attempt, Progress } from './progress'
import { upgradeSuggestion } from './upgrade'

function attempt(overrides: Partial<Attempt> = {}): Attempt {
  return {
    ts: 0,
    level: 1,
    syllableId: 'ma_2',
    base: 'ma',
    initial: 'm',
    final: 'a',
    tone: 1,
    chosenTone: 1,
    correctFirstTry: true,
    hintUsed: false,
    difficulty: 'easy',
    ...overrides
  }
}

function attempts(count: number, correct: number, difficulty: Difficulty): Attempt[] {
  return Array.from({ length: count }, (_, index) =>
    attempt({ difficulty, correctFirstTry: index < correct })
  )
}

const empty: Progress = {
  attempts: [],
  badges: [],
  dailyCount: 0,
  lastDaily: null,
  caseStars: {},
  score: 0
}

describe('upgradeSuggestion', () => {
  it('waits for enough attempts before suggesting an upgrade', () => {
    expect(upgradeSuggestion(attempts(9, 9, 'easy'), 'easy')).toBeNull()
  })

  it('suggests normal after mastering easy', () => {
    expect(upgradeSuggestion(attempts(10, 8, 'easy'), 'easy')).toBe('normal')
  })

  it('keeps easy when accuracy is below the threshold', () => {
    expect(upgradeSuggestion(attempts(10, 7, 'easy'), 'easy')).toBeNull()
  })

  it('suggests hard after mastering normal', () => {
    expect(upgradeSuggestion(attempts(16, 14, 'normal'), 'normal')).toBe('hard')
  })

  it('never suggests anything beyond hard', () => {
    expect(upgradeSuggestion(attempts(30, 30, 'hard'), 'hard')).toBeNull()
  })

  it('ignores attempts from other difficulties or without a tag', () => {
    const mixed = [
      ...attempts(20, 20, 'normal'),
      ...attempts(20, 20, 'easy'),
      attempt({ difficulty: undefined, correctFirstTry: true }),
      attempt({ difficulty: undefined, correctFirstTry: false })
    ]
    expect(upgradeSuggestion(mixed, 'easy')).toBe('normal')
    expect(upgradeSuggestion(mixed, 'normal')).toBe('hard')
  })

  it('only judges the most recent window', () => {
    const history = [
      ...attempts(10, 10, 'easy'),
      ...attempts(20, 0, 'easy')
    ]
    expect(upgradeSuggestion(history, 'easy')).toBeNull()
  })

  it('returns null for an empty history', () => {
    expect(upgradeSuggestion(empty.attempts, 'normal')).toBeNull()
  })
})
