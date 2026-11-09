import { describe, expect, it } from 'vitest'
import { cheerReply, comboReply, encourageReply, localHint, type NpcErrorType } from './npc'

const ERROR_TYPES: NpcErrorType[] = ['tone', 'initial', 'medial', 'final', 'whole']

describe('localHint', () => {
  it('never names the target tone before hint level 3', () => {
    for (const hintLevel of [0, 1, 2]) {
      for (const errorType of ERROR_TYPES) {
        const reply = localHint({ questionId: 'ma_2', errorType, hintLevel, tone: 2 })
        expect(reply.line, `${errorType}/${hintLevel}`).not.toContain('二声')
        expect(reply.line, `${errorType}/${hintLevel}`).not.toContain('答案是')
        expect(reply.hintLevel).toBe(hintLevel)
        expect(reply.line.length).toBeGreaterThan(0)
        expect(reply.line.length).toBeLessThanOrEqual(60)
      }
    }
  })

  it('reveals the tone at hint level 3', () => {
    const reply = localHint({ questionId: 'ma_2', errorType: 'tone', hintLevel: 3, tone: 2 })

    expect(reply.line).toContain('二声')
    expect(reply.line).toContain('答案是')
    expect(reply.hintLevel).toBe(3)
    expect(reply.emotion).toBe('point')
    expect(reply.highlight).toBe('tone_curve')
  })

  it('uses a different route for initial, medial, final and whole errors', () => {
    const lines = ERROR_TYPES.map(
      (errorType) =>
        localHint({ questionId: 'ma_2', errorType, hintLevel: 1, tone: 2 }).line
    )

    expect(new Set(lines).size).toBe(ERROR_TYPES.length)
  })

  it('points at the middle slide for a medial error without naming the answer', () => {
    for (const hintLevel of [0, 1, 2]) {
      const reply = localHint({ questionId: 'jia_1', errorType: 'medial', hintLevel, tone: 1 })
      expect(reply.line, `medial/${hintLevel}`).not.toContain('答案是')
      expect(reply.emotion, `medial/${hintLevel}`).toBe('think')
      expect(reply.highlight, `medial/${hintLevel}`).toBe('replay_button')
    }
  })
})

describe('cheer and encourage', () => {
  it('returns valid short replies', () => {
    const cheer = cheerReply()
    expect(cheer.emotion).toBe('cheer')
    expect(cheer.hintLevel).toBe(0)
    expect(cheer.highlight).toBe('none')
    expect(cheer.line.length).toBeGreaterThan(0)

    const encourage = encourageReply()
    expect(encourage.emotion).toBe('encourage')
    expect(encourage.hintLevel).toBe(1)
    expect(encourage.highlight).toBe('replay_button')
    expect(encourage.line.length).toBeGreaterThan(0)
  })

  it('celebrates a combo milestone with the count', () => {
    const reply = comboReply(3)

    expect(reply.emotion).toBe('cheer')
    expect(reply.line).toContain('连对 3 题')
    expect(reply.hintLevel).toBe(0)
    expect(reply.highlight).toBe('none')
    expect(reply.line.length).toBeLessThanOrEqual(60)
  })
})
