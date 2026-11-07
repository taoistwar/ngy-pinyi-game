import { useState } from 'react'
import type { ToneQuestion } from '../../game/adaptive'
import { playError, playSyllable, playSuccess, playToneContour } from '../../game/audio'
import { clueProgress } from '../../game/case-stories'
import type { Attempt } from '../../game/progress'
import type { QuestionResult } from '../../game/round'
import { pointsFor, sumPoints } from '../../game/score'
import { TONE_NAMES, type Tone } from '../../game/tone'
import type { Syllable } from '../../data/syllables'
import { ToneCurve } from '../../components/ToneCurve'
import { ListenZone } from './ListenZone'
import { NpcBubble } from './NpcBubble'
import { PlayChrome } from './PlayChrome'
import { useCombo } from './useCombo'
import { useListenSession } from './useListenSession'
import { useNpc } from './useNpc'
import type { RoundProps, Status } from './types'

export function ToneRound({ config, questions, onExit, onFinish }: RoundProps<ToneQuestion>) {
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState(0)
  const [status, setStatus] = useState<Status>('asking')
  const [firstChoice, setFirstChoice] = useState<Tone | null>(null)
  const [wrongChoices, setWrongChoices] = useState<Tone[]>([])
  const [results, setResults] = useState<QuestionResult[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [answeredCount, setAnsweredCount] = useState(0)
  const [earned, setEarned] = useState<number | null>(null)
  const npc = useNpc()

  const question = questions[index]
  const target = question.target
  const answered = status !== 'asking'
  const isLast = index === questions.length - 1
  const listen = useListenSession(config.difficulty, answered)
  const combo = useCombo((count) => npc.cheerCombo(count))
  const clues = clueProgress(config.caseId, results.filter((item) => item.correct).length, questions.length)
  const timedOut = listen.expired
  const shownCombo = wrong > 0 || timedOut ? 0 : combo.combo

  function exit() {
    if (answeredCount > 0 && !window.confirm('退出后本局成绩不会保存，确定离开吗？')) return
    onExit()
  }

  function record(firstTry: boolean, chosen: Tone, solved: boolean, points: number) {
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
        hintUsed: npc.used || wrong > 0 || timedOut
      }
    ])
    setAnsweredCount((count) => count + 1)
  }

  function choose(option: Syllable) {
    if (answered || wrongChoices.includes(option.tone)) return

    const choice = firstChoice ?? option.tone
    if (firstChoice === null) setFirstChoice(option.tone)

    if (option.tone === target.tone) {
      const firstTry = wrong === 0 && !timedOut
      const points = pointsFor({ firstTry: firstTry && !npc.used, solved: true })
      setStatus('correct')
      setEarned(points)
      npc.cheer()
      playSuccess()
      record(firstTry, choice, true, points)
      if (firstTry) combo.hit()
      else combo.miss()
      return
    }

    const nextWrong = wrong + 1
    setWrong(nextWrong)
    combo.miss()
    setWrongChoices((prev) => [...prev, option.tone])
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
      record(false, choice, false, 0)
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
      onFinish({ config, results, attempts, score: sumPoints(results.map((item) => item.points)) })
      return
    }
    setIndex((current) => current + 1)
    setWrong(0)
    setStatus('asking')
    setFirstChoice(null)
    setWrongChoices([])
    setEarned(null)
    listen.reset()
    npc.reset()
  }

  return (
    <PlayChrome
      index={index}
      total={questions.length}
      mode={1}
      combo={shownCombo}
      clues={clues}
      onExit={exit}
      footer={
        answered ? (
          <button className="primary-btn wide" onClick={next}>
            {isLast ? '查看侦查结果' : '下一题'}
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
        <p className="question-title">听一听，这是第几声？</p>
        <ListenZone
          onPlay={() => listen.play((rate) => void playSyllable(target, rate))}
          onSlow={() => listen.play((rate) => void playSyllable(target, rate), true)}
          disabled={!listen.canPlay}
          hint={answered ? null : listen.hint}
        />
      </div>

      <div className="tone-grid">
        {question.options.map((option) => {
          const state =
            answered && option.tone === target.tone
              ? 'is-correct'
              : wrongChoices.includes(option.tone)
                ? 'is-wrong'
                : ''

          return (
            <button
              key={option.tone}
              className={`tone-card tone-${option.tone} ${state}`}
              onClick={() => choose(option)}
              disabled={answered || wrongChoices.includes(option.tone)}
            >
              <span className="tone-num">第 {option.tone} 声</span>
              <span className="tone-label">{TONE_NAMES[option.tone]}</span>
              {listen.rules.showToneCurve && <ToneCurve tone={option.tone} />}
              {answered && option.tone === target.tone && earned !== null && earned > 0 && (
                <span className="points-chip">+{earned} 分</span>
              )}
            </button>
          )
        })}
      </div>

      {answered && (
        <div className="answer-strip">
          <span>正确答案</span>
          <strong className={`tone-${target.tone}`}>{target.pinyin}</strong>
          <span>{TONE_NAMES[target.tone]}</span>
        </div>
      )}

      <NpcBubble
        reply={npc.reply}
        fallback={answered ? undefined : '先听一遍，再选最像的那条调型。'}
      />
    </PlayChrome>
  )
}
