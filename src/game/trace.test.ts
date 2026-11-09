import { describe, expect, it } from 'vitest'
import { CONTOUR_TONES, matchTone, normalizeTrace, shapeOf } from './trace'

type Sample = { x: number; y: number }

// 屏幕坐标里 y 向下增大，音高越高 y 越小。
function line(fromY: number, toY: number, steps = 14): Sample[] {
  return Array.from({ length: steps }, (_, index) => ({
    x: index * 18,
    y: fromY + ((toY - fromY) * index) / (steps - 1)
  }))
}

function falling(): Sample[] {
  return [...line(260, 300, 6), ...line(300, 210, 8).slice(1)]
}

function range(values: number[]): number {
  return Math.max(...values) - Math.min(...values)
}

describe('shapeOf', () => {
  it('keeps the first tone flat', () => {
    const shape = shapeOf(1)
    expect(shape).toHaveLength(21)
    expect(range(shape.map((point) => point.y))).toBeLessThan(0.001)
  })

  it('rises for the second tone and falls for the fourth', () => {
    const rising = shapeOf(2).map((point) => point.y)
    const fallingShape = shapeOf(4).map((point) => point.y)

    expect(rising[0]).toBeLessThan(0.1)
    expect(rising[rising.length - 1]).toBeGreaterThan(0.9)
    expect(fallingShape[0]).toBeGreaterThan(0.9)
    expect(fallingShape[fallingShape.length - 1]).toBeLessThan(0.1)
  })

  it('dips in the middle for the third tone', () => {
    const thirds = shapeOf(3).map((point) => point.y)
    const middle = thirds[Math.floor(thirds.length / 2)]

    expect(middle).toBeLessThan(thirds[0])
    expect(middle).toBeLessThan(thirds[thirds.length - 1])
  })

  it('spans the full width from 0 to 1', () => {
    for (const tone of CONTOUR_TONES) {
      const shape = shapeOf(tone)
      expect(shape[0].x).toBe(0)
      expect(shape[shape.length - 1].x).toBe(1)
    }
  })
})

describe('normalizeTrace', () => {
  it('rejects a tap without a real stroke', () => {
    expect(normalizeTrace([{ x: 0, y: 0 }])).toBeNull()
    expect(normalizeTrace(line(200, 200, 3))).toBeNull()
  })

  it('rejects strokes that are too short horizontally', () => {
    expect(normalizeTrace(line(200, 260, 10).map((point) => ({ ...point, x: point.x / 6 })))).toBeNull()
  })

  it('resamples to 21 points with x spanning 0 to 1', () => {
    const points = normalizeTrace(line(240, 200, 9))
    expect(points).toHaveLength(21)
    expect(points?.[0].x).toBe(0)
    expect(points?.[20].x).toBe(1)
  })

  it('keeps a flat stroke flat even with jitter', () => {
    const jittered = line(200, 200, 14).map((point, index) => ({
      ...point,
      y: point.y + (index % 2 === 0 ? 1.5 : -1.5)
    }))
    const points = normalizeTrace(jittered)
    expect(range(points?.map((point) => point.y) ?? [0])).toBeLessThan(0.15)
  })
})

describe('matchTone', () => {
  it('reads a flat stroke as the first tone', () => {
    expect(matchTone(line(220, 220))?.tone).toBe(1)
  })

  it('reads a rising stroke as the second tone', () => {
    expect(matchTone(line(300, 180))?.tone).toBe(2)
  })

  it('reads a dip and rise as the third tone', () => {
    expect(matchTone(falling())?.tone).toBe(3)
  })

  it('reads a falling stroke as the fourth tone', () => {
    expect(matchTone(line(180, 300))?.tone).toBe(4)
  })

  it('tolerates a shaky hand', () => {
    const shaky = line(300, 180).map((point, index) => ({
      ...point,
      y: point.y + (index % 3 === 0 ? 7 : -4)
    }))

    expect(matchTone(shaky)?.tone).toBe(2)
  })

  it('returns null when there is nothing to match', () => {
    expect(matchTone([{ x: 0, y: 0 }])).toBeNull()
  })

  it('reports a distance that grows with a worse fit', () => {
    const clean = matchTone(line(300, 180))
    const messy = matchTone(
      line(300, 180).map((point, index) => ({ ...point, y: index % 2 === 0 ? 180 : 300 }))
    )

    expect(clean?.distance).toBeLessThan(messy?.distance ?? 1)
  })
})
