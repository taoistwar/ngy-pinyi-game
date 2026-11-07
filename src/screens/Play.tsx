import { useState } from 'react'
import {
  buildRound,
  type RoundConfig,
  type SpellQuestion,
  type ToneQuestion,
  type WordQuestion
} from '../game/adaptive'
import type { Progress } from '../game/progress'
import type { RoundSummary } from '../game/round'
import { SpellRound } from './play/SpellRound'
import { ToneRound } from './play/ToneRound'
import { WordRound } from './play/WordRound'

type Props = {
  config: RoundConfig
  progress: Progress
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
}

export function Play({ config, progress, onExit, onFinish }: Props) {
  const [questions] = useState(() => buildRound(config, progress))

  if (config.mode === 2) {
    return (
      <WordRound
        config={config}
        questions={questions as WordQuestion[]}
        onExit={onExit}
        onFinish={onFinish}
      />
    )
  }

  if (config.mode === 3) {
    return (
      <SpellRound
        config={config}
        questions={questions as SpellQuestion[]}
        onExit={onExit}
        onFinish={onFinish}
      />
    )
  }

  return (
    <ToneRound
      config={config}
      questions={questions as ToneQuestion[]}
      onExit={onExit}
      onFinish={onFinish}
    />
  )
}
