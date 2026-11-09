import { describe, expect, it } from 'vitest'
import { CASES } from './cases'
import { CASE_STORIES } from './case-stories'
import { DAILY_CASES, dailyCase, dailyCaseId } from './daily'

function shift(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + days))
  const y = date.getUTCFullYear()
  const m = `${date.getUTCMonth() + 1}`.padStart(2, '0')
  const d = `${date.getUTCDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

describe('DAILY_CASES', () => {
  it('offers one daily mystery per case', () => {
    expect(DAILY_CASES).toEqual(CASES.map((item) => item.id))
    expect(new Set(DAILY_CASES).size).toBe(DAILY_CASES.length)
  })
})

describe('dailyCaseId', () => {
  it('keeps the same mystery for the same day', () => {
    expect(dailyCaseId('2026-11-07')).toBe(dailyCaseId('2026-11-07'))
  })

  it('moves on to the next mystery tomorrow', () => {
    const today = DAILY_CASES.indexOf(dailyCaseId('2026-11-07'))
    const tomorrow = DAILY_CASES.indexOf(dailyCaseId('2026-11-08'))
    expect(tomorrow).toBe((today + 1) % DAILY_CASES.length)
  })

  it('walks through every mystery once per cycle', () => {
    const seen = new Set<string>()
    for (let day = 0; day < DAILY_CASES.length; day += 1) {
      seen.add(dailyCaseId(shift('2026-11-07', day)))
    }
    expect(seen.size).toBe(CASES.length)
  })

  it('keeps rotating across month and year boundaries', () => {
    expect(dailyCaseId('2026-12-01')).toBe(dailyCaseId(shift('2026-11-30', 1)))
    expect(dailyCaseId('2027-01-01')).toBe(dailyCaseId(shift('2026-12-31', 1)))
  })

  it('falls back to the first mystery when the date is unreadable', () => {
    expect(dailyCaseId('')).toBe(DAILY_CASES[0])
    expect(dailyCaseId('not-a-date')).toBe(DAILY_CASES[0])
    expect(dailyCaseId('2026-13-40')).toBe(DAILY_CASES[0])
  })
})

describe('dailyCase', () => {
  it('pairs the mystery with its case definition and report', () => {
    const item = dailyCase('2026-11-07')

    expect(item.id).toBe(dailyCaseId('2026-11-07'))
    expect(item.def.id).toBe(item.id)
    expect(item.story).toBe(CASE_STORIES[item.id])
    expect(item.story.suspects.length).toBeGreaterThan(0)
    expect(item.story.clues.length).toBeGreaterThan(0)
  })
})
