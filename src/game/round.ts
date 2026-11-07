import type { RoundConfig } from './adaptive'
import type { Attempt } from './progress'

export type QuestionResult = {
  id: string
  label: string
  expected: string
  chosen: string
  correct: boolean
  points: number
  timedOut?: boolean
}

export type RoundSummary = {
  config: RoundConfig
  results: QuestionResult[]
  attempts: Attempt[]
  score: number
}
