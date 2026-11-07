import { describe, expect, it } from 'vitest'
import { POINTS_AFTER_HELP, POINTS_FIRST_TRY, pointsFor, sumPoints } from './score'

describe('score', () => {
  it('awards full points for a first-try answer', () => {
    expect(POINTS_FIRST_TRY).toBe(10)
    expect(pointsFor({ firstTry: true, solved: true })).toBe(10)
  })

  it('awards half points when the answer came after a retry, hint or timeout', () => {
    expect(POINTS_AFTER_HELP).toBe(5)
    expect(pointsFor({ firstTry: false, solved: true })).toBe(5)
  })

  it('awards nothing when the answer had to be revealed', () => {
    expect(pointsFor({ firstTry: false, solved: false })).toBe(0)
    expect(pointsFor({ firstTry: true, solved: false })).toBe(0)
  })

  it('sums the points of a round', () => {
    expect(sumPoints([10, 5, 0, 5])).toBe(20)
    expect(sumPoints([])).toBe(0)
  })
})
