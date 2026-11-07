import type { Difficulty } from './difficulty'
import type { Attempt } from './progress'

const WINDOW = 20

const RULES = {
  easy: { min: 10, rate: 0.8, next: 'normal' as const },
  normal: { min: 16, rate: 0.85, next: 'hard' as const }
}

export function upgradeSuggestion(
  attempts: Attempt[],
  current: Difficulty
): Difficulty | null {
  if (current === 'hard') return null

  const rule = RULES[current]
  const recent = attempts
    .filter((attempt) => attempt.difficulty === current)
    .slice(-WINDOW)

  if (recent.length < rule.min) return null

  const correct = recent.filter((attempt) => attempt.correctFirstTry).length
  return correct / recent.length >= rule.rate ? rule.next : null
}
