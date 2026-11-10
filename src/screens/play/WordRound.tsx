import { useState } from 'react'
import type { WordQuestion } from '../../game/adaptive'
import { playError, playSuccess, playWord } from '../../game/audio'
import type { Attempt } from '../../game/progress'
import type { QuestionResult } from '../../game/round'
import { pointsFor, sumPoints } from '../../game/score'
import { markTone, TONE_NAMES, type Tone } from '../../game/tone'
import { BY_BASE } from '../../data/syllables'
import { ListenZone } from './ListenZone'
import { NpcBubble } from './NpcBubble'
import { PlayChrome } from './PlayChrome'
import { ReportButton } from './ReportButton'
import { useCombo } from './useCombo'
import { useListenSession } from './useListenSession'
import { useNpc } from './useNpc'
import type { RoundProps, Status } from './types'

const TONE_BUTTON_ORDER: Tone[] = [1, 2, 3, 4, 0]
const TONE_BUTTON_LABELS: Record<number, string> = { 0: '轻', 1: '一', 2: '二', 3: '三', 4: '四' }

export function WordRound({ config, questions, onExit, onFinish, progress }: RoundProps<WordQuestion>) {
  const [index, setIndex] = useState(0)
  const [selections, setSelections] = useState<(Tone | null)[]>(
    () => new Array(questions[0].word.parts.length).fill(null)
  )
  const [firstSelections, setFirstSelections] = useState<Tone[] | null>(null)
  const [badParts, setBadParts] = useState<number[]>([])
  const [wrong, setWrong] = useState(0)
  const [status, setStatus] = useState<Status>('asking')
  const [results, setResults] = useState<QuestionResult[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [answeredCount, setAnsweredCount] = useState(0)
  const [earned, setEarned] = useState<number | null>(null)
  // 孩子主动点了提示按钮（区别于答错自动触发的 NPC，用于补弱项错池过滤）
  const [hintRequested, setHintRequested] = useState(false)
  const npc = useNpc()

  const question = questions[index]
  const word = question.word
  const answered = status !== 'asking'
  const isLast = index === questions.length - 1
  const lastOfRound = progress ? progress.index === progress.total - 1 : isLast
  const complete = selections.every((tone) => tone !== null)
  const listen = useListenSession(config.difficulty, answered)
  const combo = useCombo((count) => npc.cheerCombo(count))
  const timedOut = listen.expired
  const shownCombo = wrong > 0 || timedOut ? 0 : combo.combo
  const score = sumPoints(results.map((item) => item.points))

  const preview = answered
    ? word.parts.map((part) => markTone(part.base, part.tone)).join(' ')
    : complete
      ? word.parts.map((part, i) => markTone(part.base, selections[i]!)).join(' ')
      : null

  function exit() {
    if (answeredCount > 0 && !window.confirm('退出后本局成绩不会保存，确定离开吗？')) return
    onExit()
  }

  function setTone(slot: number, tone: Tone) {
    if (answered) return
    setSelections((prev) => prev.map((value, i) => (i === slot ? tone : value)))
    setBadParts((prev) => prev.filter((index) => index !== slot))
  }

  function record(firstTry: boolean, first: Tone[], solved: boolean, points: number, attemptsUsed: 1 | 2 | 3 | 4) {
    const now = Date.now()
    const newAttempts: Attempt[] = word.parts.map((part, i) => {
      const group = BY_BASE.get(part.base)
      const syllable = group?.find((item) => item.tone === part.tone) ?? group?.[0]
      return {
        ts: now,
        level: 2,
        syllableId: `word_${word.id}_${i}`,
        base: part.base,
        initial: syllable?.initial ?? '',
        final: syllable?.final ?? '',
        tone: part.tone,
        chosenTone: first[i] ?? 0,
        wordId: word.id,
        difficulty: config.difficulty,
        correctFirstTry: !timedOut && first[i] === part.tone,
        hintUsed: npc.used || wrong > 0 || timedOut,
        // 词级试错次数写到该词每个 part 的 attempt 上（补弱项据此识别弱 part）
        attemptsUsed,
        npcUsed: hintRequested,
        timedOut
      }
    })

    setAttempts((prev) => [...prev, ...newAttempts])
    setResults((prev) => [
      ...prev,
      {
        id: word.id,
        label: word.word,
        expected: word.parts.map((part) => markTone(part.base, part.tone)).join(' '),
        chosen: word.parts.map((part, i) => markTone(part.base, first[i] ?? 0)).join(' '),
        correct: firstTry,
        points,
        timedOut: timedOut || undefined
      }
    ])
    setAnsweredCount((count) => count + 1)
  }

  function confirm() {
    if (answered || !complete) return

    const current = [...selections] as Tone[]
    const first = firstSelections ?? current
    if (firstSelections === null) setFirstSelections(current)

    const allCorrect = current.every((tone, i) => tone === word.parts[i].tone)

    if (allCorrect) {
      const firstTry = !timedOut && first.every((tone, i) => tone === word.parts[i].tone)
      const points = pointsFor({ firstTry: firstTry && !npc.used, solved: true })
      setStatus('correct')
      setEarned(points)
      npc.cheer()
      playSuccess()
      record(firstTry, first, true, points, wrong + 1 as 1 | 2 | 3)
      if (firstTry) combo.hit()
      else combo.miss()
      return
    }

    const nextWrong = wrong + 1
    const wrongSlots = word.parts
      .map((part, i) => (current[i] !== part.tone ? i : -1))
      .filter((slot) => slot >= 0)
    const focusTone = word.parts[wrongSlots[0] ?? 0].tone
    setWrong(nextWrong)
    combo.miss()
    setBadParts(wrongSlots)
    playError()

    if (nextWrong >= 3) {
      setStatus('revealed')
      setEarned(0)
      npc.reveal({
        questionId: word.id,
        errorType: 'tone',
        hintLevel: 3,
        tone: focusTone
      })
      record(false, first, false, 0, 4)
      return
    }

    npc.request({
      questionId: word.id,
      errorType: 'tone',
      hintLevel: nextWrong,
      tone: focusTone
    })
  }

  function requestHint() {
    if (answered) return
    setHintRequested(true)
    npc.request({
      questionId: word.id,
      errorType: 'tone',
      hintLevel: 1,
      tone: word.parts[0].tone
    })
  }

  function next() {
    if (!answered) return
    if (isLast) {
      onFinish({ config, results, attempts, score })
      return
    }
    const nextIndex = index + 1
    setIndex(nextIndex)
    setSelections(new Array(questions[nextIndex].word.parts.length).fill(null))
    setFirstSelections(null)
    setBadParts([])
    setWrong(0)
    setEarned(null)
    setStatus('asking')
    setHintRequested(false)
    listen.reset()
    npc.reset()
  }

  return (
    <PlayChrome
      index={progress?.index ?? index}
      total={progress?.total ?? questions.length}
      mode={2}
      combo={shownCombo}
      score={score}
      onExit={exit}
      footer={
        answered ? (
          <button className="primary-btn wide" onClick={next}>
            {lastOfRound ? '查看侦查结果' : '下一题'}
          </button>
        ) : (
          <div className="footer-actions">
            <button className="primary-btn grow" onClick={confirm} disabled={!complete}>
              确认声调
            </button>
            {wrong === 0 && (
              <button className="ghost-btn" onClick={requestHint} disabled={npc.used}>
                提示
              </button>
            )}
          </div>
        )
      }
    >
      <div className="question-panel">
        <div className="question-row">
          <p className="question-title">听词语，给每个字标上声调。</p>
          <ReportButton
            key={index}
            draft={{
              mode: 2,
              questionId: `word_${word.id}`,
              label: word.word,
              detail: word.parts.map((part) => markTone(part.base, part.tone)).join(' '),
              difficulty: config.difficulty,
              caseId: config.caseId,
              storyId: config.storyId
            }}
          />
        </div>
        <div className="word-display">{word.word}</div>
        <ListenZone
          onPlay={() => listen.play((rate) => void playWord(word, rate))}
          onSlow={() => listen.play((rate) => void playWord(word, rate), true)}
          label="播放词语"
          disabled={!listen.canPlay}
          hint={answered ? null : listen.hint}
        />
        {answered && earned !== null && earned > 0 && (
          <span className="points-chip">+{earned} 分</span>
        )}
      </div>

      <div className="syllable-list">
        {word.parts.map((part, slot) => {
          const blockState = badParts.includes(slot)
            ? 'is-wrong'
            : answered && status === 'correct'
              ? 'is-right'
              : ''

          return (
            <div key={`${word.id}-${slot}`} className={`syllable-block ${blockState}`}>
              <div className="syllable-top">
                <span className="slot-index">第 {slot + 1} 字</span>
                {answered ? (
                  <span className={`slot-preview tone-${part.tone}`}>
                    {markTone(part.base, part.tone)}
                  </span>
                ) : (
                  <span className="slot-hint">
                    {selections[slot] === null ? '选择声调' : TONE_NAMES[selections[slot]!]}
                  </span>
                )}
                {answered && <span className="slot-hint">{TONE_NAMES[part.tone]}</span>}
              </div>
              <div className="tone-pills">
                {TONE_BUTTON_ORDER.map((tone) => (
                  <button
                    key={tone}
                    className={`tone-pill tone-${tone} ${selections[slot] === tone ? 'is-selected' : ''}`}
                    onClick={() => setTone(slot, tone)}
                    disabled={answered}
                    aria-label={TONE_NAMES[tone]}
                  >
                    {TONE_BUTTON_LABELS[tone]}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className={`preview-box ${preview ? '' : 'is-empty'}`}>
        {preview ?? '选好声调后，这里会出现你的标注'}
      </div>

      <NpcBubble
        reply={npc.reply}
        fallback={answered ? undefined : '先听整个词语，再一个字一个字标声调。'}
      />
    </PlayChrome>
  )
}
