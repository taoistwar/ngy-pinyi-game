import { describe, expect, it } from 'vitest'
import { celebrationFor } from './combo'

describe('celebrationFor', () => {
  it('returns null below 5 and for non-multiples of 5', () => {
    expect(celebrationFor(0)).toBeNull()
    expect(celebrationFor(3)).toBeNull()
    expect(celebrationFor(4)).toBeNull()
    expect(celebrationFor(6)).toBeNull()
    expect(celebrationFor(12)).toBeNull()
  })

  it('celebrates 5 and 10 with dedicated lines', () => {
    expect(celebrationFor(5)).toBe('连对 5 题！')
    expect(celebrationFor(10)).toBe('连对 10 题！神探之耳！')
  })

  it('celebrates further multiples of 5 with the generic line', () => {
    expect(celebrationFor(15)).toBe('连对 15 题！无人能挡！')
    expect(celebrationFor(20)).toBe('连对 20 题！无人能挡！')
  })
})
