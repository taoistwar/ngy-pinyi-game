import { describe, expect, it } from 'vitest'
import { currentStreak, dayGap, nextStreak, streakTitle } from './streak'

describe('dayGap', () => {
  it('counts whole days between two date keys', () => {
    expect(dayGap('2026-11-09', '2026-11-09')).toBe(0)
    expect(dayGap('2026-11-08', '2026-11-09')).toBe(1)
    expect(dayGap('2026-10-31', '2026-11-02')).toBe(2)
    expect(dayGap('2026-12-31', '2027-01-01')).toBe(1)
    expect(dayGap('2026-11-09', '2026-11-08')).toBe(-1)
  })

  it('rejects malformed keys', () => {
    expect(dayGap('yesterday', '2026-11-09')).toBeNull()
    expect(dayGap('2026-11-09', '')).toBeNull()
    expect(dayGap('2026-13-40', '2026-11-09')).toBeNull()
  })
})

describe('nextStreak', () => {
  it('keeps the chain when the gap is one day', () => {
    expect(nextStreak(3, '2026-11-08', '2026-11-09')).toBe(4)
  })

  it('restarts from one after a missed day or the first check-in', () => {
    expect(nextStreak(0, null, '2026-11-09')).toBe(1)
    expect(nextStreak(7, '2026-11-05', '2026-11-09')).toBe(1)
    expect(nextStreak(7, 'garbage', '2026-11-09')).toBe(1)
  })

  it('never double counts the same day', () => {
    expect(nextStreak(4, '2026-11-09', '2026-11-09')).toBe(4)
  })
})

describe('currentStreak', () => {
  it('reads today as alive and yesterday as still alive', () => {
    expect(currentStreak(5, '2026-11-09', '2026-11-09')).toBe(5)
    expect(currentStreak(5, '2026-11-08', '2026-11-09')).toBe(5)
  })

  it('drops to zero once a day is missed', () => {
    expect(currentStreak(5, '2026-11-06', '2026-11-09')).toBe(0)
    expect(currentStreak(5, null, '2026-11-09')).toBe(0)
  })
})

describe('streakTitle', () => {
  it('encourages without shaming a broken chain', () => {
    expect(streakTitle(0)).toBe('今天还没出勤，来破一桩悬案')
    expect(streakTitle(1)).toBe('连签 1 天')
    expect(streakTitle(3)).toBe('连签 3 天')
  })
})
