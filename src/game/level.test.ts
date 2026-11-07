import { describe, expect, it } from 'vitest'
import { BADGES } from './progress'
import { LEVELS, levelFor, nextLevel } from './level'

describe('detective level', () => {
  it('starts as a trainee with no badges', () => {
    expect(levelFor(0)).toMatchObject({ label: '见习侦探', hat: 'none', minBadges: 0 })
  })

  it('upgrades at one, seven and fourteen badges', () => {
    expect(levelFor(1).label).toBe('正式侦探')
    expect(levelFor(6).label).toBe('正式侦探')
    expect(levelFor(7).label).toBe('资深侦探')
    expect(levelFor(13).label).toBe('资深侦探')
    expect(levelFor(14).label).toBe('金牌侦探')
  })

  it('caps at the highest level', () => {
    expect(levelFor(99)).toBe(LEVELS[LEVELS.length - 1])
    expect(nextLevel(LEVELS[LEVELS.length - 1])).toBeNull()
  })

  it('requires every badge for the top level', () => {
    expect(LEVELS[LEVELS.length - 1].minBadges).toBe(BADGES.length)
  })

  it('falls back to the first level for invalid counts', () => {
    expect(levelFor(-2).label).toBe('见习侦探')
    expect(levelFor(Number.NaN).label).toBe('见习侦探')
  })

  it('returns the next level while an upgrade remains', () => {
    expect(nextLevel(levelFor(0))?.label).toBe('正式侦探')
    expect(nextLevel(levelFor(6))?.label).toBe('资深侦探')
  })
})
