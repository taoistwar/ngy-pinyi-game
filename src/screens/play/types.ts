import type { RoundConfig } from '../../game/adaptive'
import type { RoundSummary } from '../../game/round'

export type RoundProps<Q> = {
  config: RoundConfig
  questions: Q[]
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
  /** 补弱项轮次逐题渲染时，用外层轮次进度覆盖本关 1 题的计数与按钮文案。 */
  progress?: { index: number; total: number }
}

export type Status = 'asking' | 'correct' | 'revealed'
