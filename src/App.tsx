import { useEffect, useRef, useState } from 'react'
import { Home } from './screens/Home'
import { Play } from './screens/Play'
import { Result } from './screens/Result'
import { Parent } from './screens/Parent'
import { CaseBrief } from './screens/CaseBrief'
import { Adventure } from './screens/adventure/Adventure'
import type { RoundConfig } from './game/adaptive'
import {
  addBadges,
  addScore,
  appendAttempts,
  caseBadgeId,
  isDailyDone,
  loadProgress,
  markDailyDone,
  recordCaseStars,
  resetProgress,
  saveProgress,
  type Progress
} from './game/progress'
import { starsFor } from './game/report'
import type { RoundSummary } from './game/round'
import { unlockAudio } from './game/audio'

type Screen =
  | { name: 'home' }
  | { name: 'brief'; config: RoundConfig }
  | { name: 'play'; config: RoundConfig; roundId: number }
  | { name: 'adventure'; config: RoundConfig; roundId: number }
  | { name: 'result'; summary: RoundSummary }
  | { name: 'parent' }

export function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const roundId = useRef(0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen])

  function start(config: RoundConfig) {
    unlockAudio()
    roundId.current += 1
    setScreen({ name: 'play', config, roundId: roundId.current })
  }

  function startAdventure(config: RoundConfig) {
    unlockAudio()
    roundId.current += 1
    setScreen({ name: 'adventure', config, roundId: roundId.current })
  }

  function finish(summary: RoundSummary) {
    let next = appendAttempts(progress, summary.attempts)
    next = addScore(next, summary.score)

    if (summary.config.daily && !isDailyDone(progress)) {
      next = markDailyDone(next)
    }

    const correctFirstTry = next.attempts.filter((attempt) => attempt.correctFirstTry).length
    const spellCorrect = next.attempts.filter(
      (attempt) => attempt.level === 3 && attempt.correctFirstTry
    ).length
    const correct = summary.results.filter((result) => result.correct).length
    const rate = summary.results.length ? correct / summary.results.length : 0
    const stars = starsFor(rate)

    if (summary.config.caseId) {
      next = recordCaseStars(next, summary.config.caseId, stars)
    }

    const earned: string[] = []
    if (next.attempts.length > 0) earned.push('first_case')
    if (stars === 3) earned.push('three_star')
    if (summary.config.caseId && stars >= 1) earned.push(caseBadgeId(summary.config.caseId))
    if (correctFirstTry >= 10) earned.push('tone_10')
    if (next.dailyCount >= 3) earned.push('daily_3')
    if (spellCorrect >= 10) earned.push('spell_10')
    next = addBadges(next, earned)

    setProgress(next)
    saveProgress(next)
    setScreen({ name: 'result', summary })
  }

  function reset() {
    resetProgress()
    setProgress(loadProgress())
    setScreen({ name: 'home' })
  }

  if (screen.name === 'brief') {
    return (
      <div className="app-shell">
        <CaseBrief
          config={screen.config}
          onStart={start}
          onBack={() => setScreen({ name: 'home' })}
        />
      </div>
    )
  }

  if (screen.name === 'play') {
    return (
      <div className="app-shell">
        <Play
          key={screen.roundId}
          config={screen.config}
          progress={progress}
          onExit={() => setScreen({ name: 'home' })}
          onFinish={finish}
        />
      </div>
    )
  }

  if (screen.name === 'adventure') {
    return (
      <div className="app-shell">
        <Adventure
          key={screen.roundId}
          config={screen.config}
          progress={progress}
          onExit={() => setScreen({ name: 'home' })}
          onFinish={finish}
        />
      </div>
    )
  }

  if (screen.name === 'result') {
    return (
      <div className="app-shell">
        <Result
          summary={screen.summary}
          totalScore={progress.score}
          onReplay={() => start({ ...screen.summary.config, daily: false })}
          onHome={() => setScreen({ name: 'home' })}
        />
      </div>
    )
  }

  if (screen.name === 'parent') {
    return (
      <div className="app-shell">
        <Parent
          progress={progress}
          onBack={() => setScreen({ name: 'home' })}
          onReset={reset}
        />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Home
        progress={progress}
        onStart={start}
        onCase={(config) => setScreen({ name: 'brief', config })}
        onParent={() => setScreen({ name: 'parent' })}
        onAdventure={startAdventure}
      />
    </div>
  )
}
