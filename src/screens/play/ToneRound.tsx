import { useState } from 'react'
import type { ToneQuestion } from '../../game/adaptive'
import { playError, playSyllable, playSuccess, playToneContour } from '../../game/audio'
import { clueProgress } from '../../game/case-stories'
import type { Attempt } from '../../game/progress'
import type { QuestionResult } from '../../game/round'
import { pointsFor, sumPoints } from '../../game/score'
import type { ContourTone } from '../../game/trace'
import { TONE_NAMES } from '../../game/tone'
import { ListenZone } from './ListenZone'
import { NpcBubble } from './NpcBubble'
import { PlayChrome } from './PlayChrome'
import { ReportButton } from './ReportButton'
import { ToneTrace } from './ToneTrace'
import { useCombo } from './useCombo'
import { useListenSession } from './useListenSession'
import { useNpc } from './useNpc'
import type { RoundProps, Status } from './types'

export function ToneRound({ config, questions, onExit, onFinish, progress }: RoundProps<ToneQuestion>) {
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [status, setStatus] = useState<Status>('asking')
  const [firstChoice, setFirstChoice] = useState<ContourTone | null>(null)
  const [wrongChoices, setWrongChoices] = useState<ContourTone[]>([])
  const [lastMatch, setLastMatch] = useState<ContourTone | null>(null)
  const [results, setResults] = useState<QuestionResult[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [answeredCount, setAnsweredCount] = useState(0)
  // 孩子主动点了提示按钮（区别于答错自动触发的 NPC，用于补弱项错池过滤）
  const [hintRequested, setHintRequested] = useState(false)
  const [earned, setEarned] = useState<number | null>(null)
  const npc = useNpc()

  const question = questions[index]
  const target = question.target
  const answered = status !== 'asking'
  const isLast = index === questions.length - 1
  const lastOfRound = progress ? progress.index === progress.total - 1 : isLast
  const listen = useListenSession(config.difficulty, answered)
  const combo = useCombo((count) => npc.cheerCombo(count))
  const clues = clueProgress(
    config.caseId ?? config.storyId,
    results.filter((item) => item.correct).length,
    questions.length
  )
  const timedOut = listen.expired
  const shownCombo = wrong > 0 || timedOut ? 0 : combo.combo
  const score = sumPoints(results.map((item) => item.points))

  function exit() {
    if (answeredCount > 0 && !window.confirm('退出后本局成绩不会保存，确定离开吗？')) return
    onExit()
  }

  function record(firstTry: boolean, chosen: ContourTone, solved: boolean, points: number, attemptsUsed: 1 | 2 | 3 | 4) {
    setResults((prev) => [
      ...prev,
      {
        id: target.id,
        label: target.pinyin,
        expected: TONE_NAMES[target.tone],
        chosen: TONE_NAMES[chosen],
        correct: firstTry,
        points,
        timedOut: timedOut || undefined
      }
    ])
    setAttempts((prev) => [
      ...prev,
      {
        ts: Date.now(),
        level: 1,
        syllableId: target.id,
        base: target.base,
        initial: target.initial,
        final: target.final,
        tone: target.tone,
        chosenTone: chosen,
        difficulty: config.difficulty,
        correctFirstTry: firstTry,
        hintUsed: npc.used || wrong > 0 || timedOut,
        attemptsUsed,
        npcUsed: hintRequested,
        timedOut
      }
    ])
    setAnsweredCount((count) => count + 1)
  }

  function choose(tone: ContourTone) {
    if (answered) return
    setLastMatch(tone)

    const choice = firstChoice ?? tone
    if (firstChoice === null) setFirstChoice(tone)

    if (wrongChoices.includes(tone)) {
      // 又画成同一声：不重复计错，但让调调再提示一次
      npc.request({ questionId: target.id, errorType: 'tone', hintLevel: wrong, tone: target.tone })
      return
    }

    if (tone === target.tone) {
      const firstTry = wrong === 0 && !timedOut
      const points = pointsFor({ firstTry: firstTry && !npc.used, solved: true })
      setStatus('correct')
      setEarned(points)
      npc.cheer()
      playSuccess()
      record(firstTry, choice, true, points, wrong + 1 as 1 | 2 | 3)
      if (firstTry) combo.hit()
      else combo.miss()
      return
    }

    const nextWrong = wrong + 1
    setWrong(nextWrong)
    combo.miss()
    setWrongChoices((prev) => [...prev, tone])
    playError()

    if (nextWrong >= 3) {
      setStatus('revealed')
      setEarned(0)
      npc.reveal({
        questionId: target.id,
        errorType: 'tone',
        hintLevel: 3,
        tone: target.tone
      })
      record(false, choice, false, 0, 4)
      return
    }

    npc.request({
      questionId: target.id,
      errorType: 'tone',
      hintLevel: nextWrong,
      tone: target.tone
    })
  }

  function requestHint() {
    if (answered) return
    setHintRequested(true)
    npc.request({
      questionId: target.id,
      errorType: 'tone',
      hintLevel: 1,
      tone: target.tone
    })
  }

  function next() {
    if (!answered) return
    if (isLast) {
      onFinish({ config, results, attempts, score })
      return
    }
    setIndex((current) => current + 1)
    setWrong(0)
    setStatus('asking')
    setFirstChoice(null)
    setWrongChoices([])
    setLastMatch(null)
    setEarned(null)
    setHintRequested(false)
    listen.reset()
    npc.reset()
  }

  return (
    <PlayChrome
      index={progress?.index ?? index}
      total={progress?.total ?? questions.length}
      mode={1}
      combo={shownCombo}
      clues={clues}
      score={score}
      onExit={exit}
      footer={
        answered ? (
          <button className="primary-btn wide" onClick={next}>
            {lastOfRound ? '查看侦查结果' : '下一题'}
          </button>
        ) : (
          <div className="footer-actions">
            {wrong > 0 && (
              <button className="soft-btn grow" onClick={() => playToneContour(target.tone)}>
                听调型提示
              </button>
            )}
            <button className="ghost-btn grow" onClick={requestHint} disabled={npc.used}>
              让调调提示
            </button>
          </div>
        )
      }
    >
      <div className="question-panel">
        <div className="question-row">
          <p className="question-title">听一听，这是第几声？</p>
          <ReportButton
            key={index}
            draft={{
              mode: 1,
              questionId: target.id,
              label: target.pinyin,
              base: target.base,
              initial: target.initial,
              final: target.final,
              tone: target.tone,
              difficulty: config.difficulty,
              caseId: config.caseId,
              storyId: config.storyId
            }}
          />
        </div>
        <ListenZone
          onPlay={() => listen.play((rate) => void playSyllable(target, rate))}
          onSlow={() => listen.play((rate) => void playSyllable(target, rate), true)}
          disabled={!listen.canPlay}
          hint={answered ? null : listen.hint}
        />
      </div>

      <ToneTrace
        key={index}
        disabled={answered}
        showGuides={listen.rules.showToneCurve || answered}
        answer={target.tone as ContourTone}
        outcome={
          lastMatch === null ? null : { tone: lastMatch, correct: lastMatch === target.tone }
        }
        onTrace={choose}
      />

      {answered && (
        <div className="answer-strip">
          <span>正确答案</span>
          <strong className={`tone-${target.tone}`}>{target.pinyin}</strong>
          <span>{TONE_NAMES[target.tone]}</span>
          {earned !== null && earned > 0 && <span className="points-chip">+{earned} 分</span>}
        </div>
      )}

      <NpcBubble
        reply={npc.reply}
        fallback={answered ? undefined : '先听一遍，跟着调子画一条线。'}
      />
    </PlayChrome>
  )
}
