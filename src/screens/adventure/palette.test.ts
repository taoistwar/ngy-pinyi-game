import { describe, expect, it } from 'vitest'
import {
  SCENE_COLORS,
  VIEW_H,
  VIEW_W,
  isFloatingPlatform,
  mixColor,
  platformDecor,
  skyColorAt,
  starField
} from './palette'

describe('adventure palette', () => {
  it('mixes two RGB colors channel by channel', () => {
    expect(mixColor(0x000000, 0xffffff, 0)).toBe(0x000000)
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff)
    expect(mixColor(0x000000, 0xffffff, 0.5)).toBe(0x808080)
    expect(mixColor(0x123456, 0x123456, 0.3)).toBe(0x123456)
    expect(mixColor(0xff0000, 0x0000ff, 0.5)).toBe(0x800080)
  })

  it('clamps the mix factor into [0, 1]', () => {
    expect(mixColor(0x112233, 0x445566, -2)).toBe(0x112233)
    expect(mixColor(0x112233, 0x445566, 3)).toBe(0x445566)
    expect(mixColor(0x112233, 0x445566, NaN)).toBe(0x112233)
  })

  it('builds a three-stop sky gradient with stable endpoints', () => {
    expect(skyColorAt(0)).toBe(SCENE_COLORS.skyTop)
    expect(skyColorAt(0.5)).toBe(SCENE_COLORS.skyMid)
    expect(skyColorAt(1)).toBe(SCENE_COLORS.skyHorizon)
    expect(skyColorAt(-1)).toBe(SCENE_COLORS.skyTop)
    expect(skyColorAt(2)).toBe(SCENE_COLORS.skyHorizon)
  })

  it('keeps the sky gradient monotonic and inside the endpoint colors', () => {
    const samples = Array.from({ length: 21 }, (_, i) => skyColorAt(i / 20))
    for (const color of samples) {
      expect(color).toBeGreaterThanOrEqual(0)
      expect(color).toBeLessThanOrEqual(0xffffff)
    }
    // 顶部到地平线整体越来越亮
    const brightness = (c: number) => (c >> 16) + ((c >> 8) & 0xff) + (c & 0xff)
    expect(brightness(samples[20])).toBeGreaterThan(brightness(samples[0]))
  })

  it('generates a deterministic star field inside the visible sky', () => {
    const a = starField(30, 7)
    const b = starField(30, 7)
    const c = starField(30, 8)
    expect(a).toHaveLength(30)
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
    for (const star of a) {
      expect(star.x).toBeGreaterThanOrEqual(0)
      expect(star.x).toBeLessThanOrEqual(VIEW_W)
      expect(star.y).toBeGreaterThanOrEqual(0)
      expect(star.y).toBeLessThanOrEqual(VIEW_H * 0.55)
      expect(star.r).toBeGreaterThan(0)
      expect(star.r).toBeLessThanOrEqual(2)
      expect(star.alpha).toBeGreaterThan(0)
      expect(star.alpha).toBeLessThanOrEqual(1)
    }
  })

  it('handles non-positive star counts without producing stars', () => {
    expect(starField(0)).toEqual([])
    expect(starField(-3)).toEqual([])
  })

  it('recognizes thin floating platforms', () => {
    expect(isFloatingPlatform({ h: 20 })).toBe(true)
    expect(isFloatingPlatform({ h: 24 })).toBe(true)
    expect(isFloatingPlatform({ h: 80 })).toBe(false)
  })

  it('places platform decorations inside the platform with edge padding', () => {
    const rect = { x: 520, y: 640, w: 360, h: 80 }
    const decor = platformDecor(rect, 3)
    expect(decor.length).toBeGreaterThan(0)
    expect(platformDecor(rect, 3)).toEqual(decor)
    for (const item of decor) {
      expect(item.x).toBeGreaterThanOrEqual(rect.x + 12)
      expect(item.x).toBeLessThanOrEqual(rect.x + rect.w - 12)
      expect(['flower', 'grass', 'mushroom']).toContain(item.kind)
    }
  })

  it('keeps decorations inside narrow floating platforms too', () => {
    const rect = { x: 620, y: 470, w: 120, h: 20 }
    const decor = platformDecor(rect, 9)
    expect(decor.length).toBeGreaterThan(0)
    for (const item of decor) {
      expect(item.x).toBeGreaterThanOrEqual(rect.x + 12)
      expect(item.x).toBeLessThanOrEqual(rect.x + rect.w - 12)
    }
  })
})
