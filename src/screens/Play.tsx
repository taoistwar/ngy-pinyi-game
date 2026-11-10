import { useState } from 'react'
import {
  buildRound,
  type RoundConfig,
  type SpellQuestion,
  type ToneQuestion,
  type WordQuestion
} from '../game/adaptive'
import { buildMasteryRound } from '../game/mastery-round'
import type { Progress } from '../game/progress'
import type { Question } from '../game/question-options'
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
  const [questions] = useState(() =>
    config.mastery ? buildMasteryRound(progress.mastery ?? {}, config.count, progress, config.difficulty) : buildRound(config, progress)
  )

  if (config.mastery) {
    return <MasteryRound config={config} questions={questions} onExit={onExit} onFinish={onFinish} />
  }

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

/** 补弱项轮次：`buildMasteryRound` 产出混合 kind 的 10 题，逐题委托对应子关渲染。 */
function MasteryRound({
  config,
  questions,
  onExit,
  onFinish
}: {
  config: RoundConfig
  questions: Question[]
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
}) {
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<RoundSummary['results']>([])
  const [attempts, setAttempts] = useState<RoundSummary['attempts']>([])
  const [score, setScore] = useState(0)

  const question = questions[index]
  const isLast = index === questions.length - 1

  if (!question) return null

  function finishCurrent(sub: RoundSummary) {
    const nextResults = [...results, ...sub.results]
    const nextAttempts = [...attempts, ...sub.attempts]
    const nextScore = score + sub.score
    setResults(nextResults)
    setAttempts(nextAttempts)
    setScore(nextScore)
    if (isLast) {
      onFinish({ config, results: nextResults, attempts: nextAttempts, score: nextScore })
      return
    }
    setIndex((current) => current + 1)
  }

  function exit() {
    if (results.length > 0) {
      window.confirm?.('退出后本局成绩不会保存，确定离开吗？')
    }
    onExit()
  }

  const subOnExit = () => exit()
  const subOnFinish = (sub: RoundSummary) => finishCurrent(sub)

  return (
    <div className="app-shell">
      {question.kind === 'word' ? (
        <WordRound key={index} config={config} questions={[question]} onExit={subOnExit} onFinish={subOnFinish} />
      ) : question.kind === 'spell' ? (
        <SpellRound key={index} config={config} questions={[question]} onExit={subOnExit} onFinish={subOnFinish} />
      ) : (
        <ToneRound key={index} config={config} questions={[question]} onExit={subOnExit} onFinish={subOnFinish} />
      )}
      {index > 0 && (
        <p className="mastery-progress">第 {index + 1} / {questions.length} 题</p>
      )}
    </div>
  )
}
