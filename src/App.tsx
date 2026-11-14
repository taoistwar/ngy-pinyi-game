import { useEffect, useRef, useState } from 'react'
import { AudioReview } from './screens/AudioReview'
import { Home } from './screens/Home'
import { Play } from './screens/Play'
import { Result } from './screens/Result'
import { Parent } from './screens/Parent'
import { CaseBrief } from './screens/CaseBrief'
import { Adventure } from './screens/adventure/Adventure'
import { MoleRush } from './screens/minigame/MoleRush'
import type { RoundConfig } from './game/adaptive'
import {
  addBadges,
  addPerfectRound,
  addScore,
  appendAttempts,
  bumpSession,
  caseBadgeId,
  equipGear,
  gearStats,
  isDailyDone,
  loadProgress,
  markDailyDone,
  recordCaseStars,
  resetProgress,
  saveProgress,
  todayKey,
  type Progress
} from './game/progress'
import { registerRoundSettlements } from './game/mastery'
import { looksFor, unlockedGear, type GearSlot } from './game/gear'
import { currentStreak } from './game/streak'
import { starsFor } from './game/report'
import type { RoundSummary } from './game/round'
import { unlockAudio } from './game/audio'

type Screen =
  | { name: 'home' }
  | { name: 'brief'; config: RoundConfig }
  | { name: 'play'; config: RoundConfig; roundId: number }
  | { name: 'adventure'; config: RoundConfig; roundId: number }
  | { name: 'minigame'; config: RoundConfig; roundId: number }
  | { name: 'result'; summary: RoundSummary; streak: number; newGear: string[] }
  | { name: 'parent' }
  | { name: 'audio-review' }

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

  function startMinigame(config: RoundConfig) {
    unlockAudio()
    roundId.current += 1
    setScreen({ name: 'minigame', config, roundId: roundId.current })
  }

  function record(summary: RoundSummary) {
    const before = unlockedGear(gearStats(progress))
    let next = appendAttempts(progress, summary.attempts)
    next = addScore(next, summary.score)

    // 个人错项：登记本局错项 + 推进"已学会"。session = 任意一次结算（+1，B5①）
    const sessionKey = (progress.sessions ?? 0) + 1
    next = bumpSession(next)
    next = {
      ...next,
      mastery: registerRoundSettlements(summary.attempts, next.mastery ?? {}, sessionKey)
    }

    if (summary.config.daily && !isDailyDone(progress)) {
      next = markDailyDone(next)
    }

    const correctFirstTry = next.attempts.filter((attempt) => attempt.correctFirstTry).length
    const spellCorrect = next.attempts.filter(
      (attempt) => attempt.level === 3 && attempt.correctFirstTry
    ).length
    const correct = summary.results.filter((result) => result.correct).length
    const total = summary.results.length
    const rate = total ? correct / total : 0
    const stars = starsFor(rate)
    if (total > 0 && correct === total) {
      next = addPerfectRound(next)
    }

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

    const newGear = unlockedGear(gearStats(next)).filter((id) => !before.includes(id))
    const streak = currentStreak(next.dailyStreak, next.lastDaily, todayKey())

    return { next, streak, newGear }
  }

  function finish(summary: RoundSummary) {
    const { next, streak, newGear } = record(summary)
    setProgress(next)
    saveProgress(next)
    setScreen({ name: 'result', summary, streak, newGear })
  }

  // 小游戏自带收工面板，这里只写档案，不跳结算页。
  function finishMinigame(summary: RoundSummary) {
    const { next } = record(summary)
    setProgress(next)
    saveProgress(next)
  }

  function equip(slot: GearSlot, id: string) {
    const next = equipGear(progress, slot, id)
    setProgress(next)
    saveProgress(next)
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

  if (screen.name === 'minigame') {
    return (
      <div className="app-shell">
        <MoleRush
          key={screen.roundId}
          config={screen.config}
          progress={progress}
          onExit={() => setScreen({ name: 'home' })}
          onFinish={finishMinigame}
          onReplay={() => startMinigame(screen.config)}
        />
      </div>
    )
  }

  if (screen.name === 'result') {
    const gear = looksFor(progress.equipped)
    return (
      <div className="app-shell">
        <Result
          summary={screen.summary}
          totalScore={progress.score}
          streak={screen.streak}
          newGear={screen.newGear}
          glasses={gear.glasses}
          lens={gear.lens}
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

  if (screen.name === 'audio-review') {
    return (
      <div className="app-shell">
        <AudioReview onBack={() => setScreen({ name: 'home' })} />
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
        onAudioReview={() => setScreen({ name: 'audio-review' })}
        onEquip={equip}
        onAdventure={startAdventure}
        onMinigame={startMinigame}
      />
    </div>
  )
}
