import { useEffect, useRef, useState } from 'react'
import { Celebration } from '../../components/Celebration'
import { buildRound, type RoundConfig, type ToneQuestion } from '../../game/adaptive'
import { DIFFICULTIES, difficultyOf } from '../../game/difficulty'
import {
  MOLE_HIT_MS,
  MOLE_HOLES,
  MOLE_REST_MS,
  molePace,
  moleRecord,
  moleScore,
  moleTurn,
  moleVerdict,
  type MoleTurn
} from '../../game/mole'
import type { Progress } from '../../game/progress'
import type { RoundSummary } from '../../game/round'
import type { Tone } from '../../game/tone'
import { playError, playSuccess, playSyllable } from '../../game/audio'

type Props = {
  config: RoundConfig
  progress: Progress
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
  onReplay: () => void
}

type Phase = 'play' | 'hit' | 'duck' | 'end'
type CardState = 'up' | 'hit' | 'miss' | 'down'
type RoundRecord = ReturnType<typeof moleRecord>

const STATE_CLASS: Record<CardState, string> = {
  up: 'is-up',
  hit: 'is-hit',
  miss: 'is-miss',
  down: 'is-down'
}

export function MoleRush({ config, progress, onExit, onFinish, onReplay }: Props) {
  const [turns] = useState<MoleTurn[]>(() =>
    (buildRound(config, progress) as ToneQuestion[]).map((question, index) =>
      moleTurn(question, index)
    )
  )
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('play')
  const [states, setStates] = useState<Record<number, CardState>>({})
  const [hits, setHits] = useState(0)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [note, setNote] = useState('')
  const [records, setRecords] = useState<RoundRecord[]>([])
  // 敲错发生在冒头计时器创建之后，用 ref 才能让逃跑时的结算读到第一次敲错的声调与敲错次数。
  const firstWrong = useRef<Tone | null>(null)
  const wrongTaps = useRef(0)
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish

  const total = turns.length
  const turn = turns[index]
  const pace = molePace(config.difficulty)
  const difficulty = difficultyOf(config.difficulty)
  const tierLabel = DIFFICULTIES.find((item) => item.id === difficulty)?.label ?? '普通'

  function advance() {
    setStates({})
    setNote('')
    firstWrong.current = null
    wrongTaps.current = 0
    if (index + 1 >= total) {
      setPhase('end')
      return
    }
    setIndex(index + 1)
    setPhase('play')
  }

  function escape(current: MoleTurn) {
    setStates(Object.fromEntries(current.cards.map((card) => [card.hole, 'down' as CardState])))
    setStreak(0)
    setNote('这只跑掉了，再听一声。')
    setRecords((prev) => [
      ...prev,
      moleRecord({
        target: current.target.syllable,
        chosenTone: firstWrong.current,
        wrongTaps: wrongTaps.current,
        hit: false,
        escaped: true,
        points: 0,
        difficulty
      })
    ])
    setPhase('duck')
  }

  useEffect(() => {
    if (phase === 'play') {
      void playSyllable(turn.target.syllable, pace.speechRate)
      const timer = window.setTimeout(() => escape(turn), pace.upMs)
      return () => window.clearTimeout(timer)
    }
    if (phase === 'hit' || phase === 'duck') {
      const timer = window.setTimeout(advance, phase === 'hit' ? MOLE_HIT_MS : MOLE_REST_MS)
      return () => window.clearTimeout(timer)
    }
  }, [phase, index])

  useEffect(() => {
    if (phase !== 'end') return
    finishRef.current({
      config,
      results: records.map((record) => record.result),
      attempts: records.map((record) => record.attempt),
      score
    })
  }, [phase])

  function tap(hole: number, cardTone: Tone, cardState: CardState) {
    if (phase !== 'play' || cardState !== 'up') return
    if (cardTone !== turn.target.tone) {
      setStates((prev) => ({ ...prev, [hole]: 'miss' }))
      if (firstWrong.current === null) firstWrong.current = cardTone
      wrongTaps.current += 1
      setStreak(0)
      setNote('不是这一声，再听一次。')
      playError()
      return
    }
    const gained = moleScore(streak)
    const combo = streak + 1
    setStates((prev) => ({ ...prev, [hole]: 'hit' }))
    setScore((prev) => prev + gained)
    setStreak(combo)
    setBestStreak((prev) => Math.max(prev, combo))
    setHits((prev) => prev + 1)
    setNote(`敲中了！+${gained} 分`)
    setRecords((prev) => [
      ...prev,
      moleRecord({
        target: turn.target.syllable,
        chosenTone: firstWrong.current,
        wrongTaps: wrongTaps.current,
        hit: true,
        escaped: false,
        points: gained,
        difficulty
      })
    ])
    playSuccess()
    setPhase('hit')
  }

  function exit() {
    if (
      phase !== 'end' &&
      records.length > 0 &&
      !window.confirm('退出后本局成绩不会保存，确定离开吗？')
    ) {
      return
    }
    onExit()
  }

  const verdict = moleVerdict(hits, total)

  return (
    <div className="screen mole-screen">
      <header className="mole-header">
        <button className="mole-exit" onClick={exit}>
          返回
        </button>
        <div className="mole-title">
          <h1>声调打地鼠</h1>
          <span className="mole-tag">{tierLabel}档 · 计入积分</span>
        </div>
        <span className="mole-count">
          第 {Math.min(index + 1, total)} / {total} 只
        </span>
      </header>

      <div className="mole-hud">
        <span className="mole-score">得分 {score}</span>
        <span className="mole-streak">连对 {streak}</span>
        <span className="mole-hits">敲中 {hits}</span>
        <span className="mole-best">最长连对 {bestStreak}</span>
      </div>

      {phase === 'end' ? (
        <section className="mole-end">
          <Celebration message="收工！" />
          <p className="end-verdict">
            <strong>{verdict.title}</strong>
            <span>{verdict.line}</span>
          </p>
          <p className="end-stats">
            敲中 {hits} / {total} 只 · 得分 {score} · 最长连对 {bestStreak}
          </p>
          <p className="end-saved">本局成绩已保存到本机，家长报告里能看到敲错的声调。</p>
          <div className="end-actions">
            <button onClick={onReplay}>再来一局</button>
            <button onClick={onExit}>返回首页</button>
          </div>
        </section>
      ) : (
        <>
          <p className="mole-ask">
            听一听，敲出 <strong>第 {turn.target.tone} 声</strong> 的那只地鼠
          </p>
          <div className="mole-timer" aria-hidden="true">
            <span
              key={index}
              className={phase === 'play' ? 'is-running' : ''}
              style={{ animationDuration: `${pace.upMs}ms` }}
            />
          </div>
          <div className="mole-board">
            {Array.from({ length: MOLE_HOLES }, (_, hole) => {
              const card = turn.cards.find((item) => item.hole === hole)
              const state: CardState = card ? states[hole] ?? 'up' : 'down'
              return (
                <div key={hole} className={`mole-hole ${card ? STATE_CLASS[state] : 'is-empty'}`}>
                  {card && state !== 'down' ? (
                    <button
                      className={`mole-card ${STATE_CLASS[state]}`}
                      onClick={() => tap(hole, card.tone, state)}
                    >
                      {card.pinyin}
                    </button>
                  ) : (
                    <span className="mole-dirt" />
                  )}
                </div>
              )
            })}
          </div>
          <p className="mole-note">{note}</p>
        </>
      )}
    </div>
  )
}
