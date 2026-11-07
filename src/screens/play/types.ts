import type { RoundConfig } from '../../game/adaptive'
import type { RoundSummary } from '../../game/round'

export type RoundProps<Q> = {
  config: RoundConfig
  questions: Q[]
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
}

export type Status = 'asking' | 'correct' | 'revealed'
