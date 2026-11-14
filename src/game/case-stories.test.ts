import { describe, expect, it } from 'vitest'
import { CASES } from './cases'
import { CASE_STORIES, clueProgress, cluesEarned, storyFor } from './case-stories'

describe('CASE_STORIES', () => {
  it('gives every case a story', () => {
    for (const item of CASES) {
      expect(CASE_STORIES[item.id], item.id).toBeTruthy()
    }
    expect(Object.keys(CASE_STORIES)).toHaveLength(CASES.length)
  })

  it('keeps each story complete and kid-friendly', () => {
    for (const item of CASES) {
      const story = CASE_STORIES[item.id]
      expect(story.reporter.length, item.id).toBeGreaterThan(0)
      expect(story.reporterLine.length, item.id).toBeGreaterThan(0)
      expect(story.brief.length, item.id).toBeGreaterThan(0)
      expect(story.suspects, item.id).toHaveLength(3)
      expect(new Set(story.suspects.map((s) => s.name)).size, item.id).toBe(3)
      expect(story.culprit, item.id).toBeGreaterThanOrEqual(0)
      expect(story.culprit, item.id).toBeLessThan(3)
      expect(story.clues.length, item.id).toBeGreaterThanOrEqual(4)
      expect(story.solved.length, item.id).toBeGreaterThan(0)
      expect(story.perfect.length, item.id).toBeGreaterThan(0)
      expect(story.opening.length, item.id).toBeGreaterThan(0)
    }
  })

  it('gives every case a scene emoji and every suspect a distinct face emoji', () => {
    for (const item of CASES) {
      const story = CASE_STORIES[item.id]
      expect(story.emoji.length, item.id).toBeGreaterThan(0)
      const faces = story.suspects.map((suspect) => suspect.emoji)
      for (const face of faces) {
        expect(face.length, item.id).toBeGreaterThan(0)
      }
      expect(new Set(faces).size, item.id).toBe(3)
      expect(faces, item.id).not.toContain(story.emoji)
    }
  })

  it('looks up a story by case id and falls back for unknown ids', () => {
    expect(storyFor('case1')?.suspects).toHaveLength(3)
    expect(storyFor('nope')).toBeNull()
  })
})

describe('cluesEarned', () => {
  it('scales clue cards with the first-try correct ratio', () => {
    expect(cluesEarned(0, 10, 4)).toBe(0)
    expect(cluesEarned(1, 10, 4)).toBe(0)
    expect(cluesEarned(3, 10, 4)).toBe(1)
    expect(cluesEarned(5, 10, 4)).toBe(2)
    expect(cluesEarned(8, 10, 4)).toBe(3)
    expect(cluesEarned(9, 10, 4)).toBe(3)
  })

  it('awards every clue when all questions are first-try correct', () => {
    expect(cluesEarned(10, 10, 4)).toBe(4)
    expect(cluesEarned(1, 1, 4)).toBe(4)
    expect(cluesEarned(8, 8, 5)).toBe(5)
  })

  it('returns zero for invalid totals', () => {
    expect(cluesEarned(5, 0, 4)).toBe(0)
    expect(cluesEarned(5, 10, 0)).toBe(0)
    expect(cluesEarned(-1, 10, 4)).toBe(0)
  })
})

describe('clueProgress', () => {
  it('reports the clue track for a case round', () => {
    expect(clueProgress('case1', 0, 10)).toEqual({ found: 0, total: 4 })
    expect(clueProgress('case1', 3, 10)).toEqual({ found: 1, total: 4 })
    expect(clueProgress('case1', 10, 10)).toEqual({ found: 4, total: 4 })
  })

  it('stays silent outside a case', () => {
    expect(clueProgress(undefined, 5, 10)).toBeNull()
    expect(clueProgress('nope', 5, 10)).toBeNull()
  })
})
