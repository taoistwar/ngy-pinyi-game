import { describe, expect, it } from 'vitest'
import {
  DEFAULT_EQUIPPED,
  GEAR,
  gearLabel,
  isUnlocked,
  looksFor,
  unlockedGear,
  type GearStats
} from './gear'

const EMPTY: GearStats = { badges: 0, streak: 0, perfectRounds: 0, casesCleared: 0 }
const ALL: GearStats = { badges: 14, streak: 9, perfectRounds: 5, casesCleared: 9 }

describe('GEAR', () => {
  it('holds three tiers per slot with unique ids', () => {
    expect(GEAR).toHaveLength(6)
    expect(new Set(GEAR.map((item) => item.id)).size).toBe(6)
    expect(GEAR.filter((item) => item.slot === 'glasses')).toHaveLength(3)
    expect(GEAR.filter((item) => item.slot === 'lens')).toHaveLength(3)
    for (const item of GEAR) {
      expect(item.label.length).toBeGreaterThan(0)
      expect(item.need.length).toBeGreaterThan(0)
    }
  })

  it('starts every slot with a default piece already owned', () => {
    for (const slot of ['glasses', 'lens'] as const) {
      const defaults = GEAR.filter((item) => item.slot === slot && isUnlocked(item.id, EMPTY))
      expect(defaults.map((item) => item.id)).toEqual([DEFAULT_EQUIPPED[slot]])
    }
  })

  it('gates the higher tiers on goals', () => {
    expect(isUnlocked('glasses_square', { ...EMPTY, streak: 2 })).toBe(false)
    expect(isUnlocked('glasses_square', { ...EMPTY, streak: 3 })).toBe(true)
    expect(isUnlocked('glasses_gold', { ...EMPTY, perfectRounds: 2 })).toBe(false)
    expect(isUnlocked('glasses_gold', { ...EMPTY, perfectRounds: 3 })).toBe(true)
    expect(isUnlocked('lens_brass', { ...EMPTY, casesCleared: 3 })).toBe(true)
    expect(isUnlocked('lens_gold', { ...EMPTY, badges: 9 })).toBe(false)
    expect(isUnlocked('lens_gold', { ...EMPTY, badges: 10 })).toBe(true)
  })

  it('lists the whole collection once every goal is met', () => {
    expect(unlockedGear(ALL)).toEqual(GEAR.map((item) => item.id))
    expect(unlockedGear(EMPTY)).toEqual([DEFAULT_EQUIPPED.glasses, DEFAULT_EQUIPPED.lens])
  })

  it('labels pieces and falls back quietly for unknown ids', () => {
    expect(gearLabel('glasses_gold')).toBe(GEAR.find((i) => i.id === 'glasses_gold')?.label)
    expect(gearLabel('nope')).toBe('')
  })

  it('resolves the equipped looks with a default fallback', () => {
    expect(looksFor({ glasses: 'glasses_gold', lens: 'lens_brass' })).toEqual({
      glasses: 'gold',
      lens: 'brass'
    })
    expect(looksFor({ glasses: 'nope', lens: 'nope' })).toEqual({
      glasses: 'round',
      lens: 'wood'
    })
  })
})
