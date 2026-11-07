import { describe, expect, it } from 'vitest'
import { DIFFICULTIES, difficultyOf, rulesFor } from './difficulty'

describe('difficulty', () => {
  it('keeps easy rounds slow, unlimited and curve-assisted', () => {
    expect(rulesFor('easy')).toEqual({
      speechRate: 0.9,
      answerSeconds: null,
      maxPlays: null,
      showToneCurve: true
    })
  })

  it('gives normal rounds a ten second window and two replays', () => {
    expect(rulesFor('normal')).toEqual({
      speechRate: 1,
      answerSeconds: 10,
      maxPlays: 3,
      showToneCurve: false
    })
  })

  it('speeds up hard rounds without relaxing the window', () => {
    expect(rulesFor('hard')).toEqual({
      speechRate: 1.1,
      answerSeconds: 10,
      maxPlays: 3,
      showToneCurve: false
    })
  })

  it('falls back to normal for missing or unknown values', () => {
    expect(difficultyOf(undefined)).toBe('normal')
    expect(difficultyOf('nope' as never)).toBe('normal')
    expect(DIFFICULTIES.map((item) => item.id)).toEqual(['easy', 'normal', 'hard'])
  })
})
