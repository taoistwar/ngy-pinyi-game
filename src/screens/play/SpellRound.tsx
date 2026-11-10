import { useState } from 'react'
import type { SpellQuestion } from '../../game/adaptive'
import { playError, playSyllable, playSuccess } from '../../game/audio'
import { clueProgress } from '../../game/case-stories'
import type { Attempt } from '../../game/progress'
import type { QuestionResult } from '../../game/round'
import { pointsFor, sumPoints } from '../../game/score'
import {
  correctSpellSelection,
  emptySpellSelection,
  spellComplete,
  spellCorrect,
  spellErrorType,
  spellText,
  type SpellSelection
} from '../../game/spell'
import { TONE_NAMES, type Tone } from '../../game/tone'
import { ListenZone } from './ListenZone'
import { NpcBubble } from './NpcBubble'
import { OptionGroup } from './OptionGroup'
import { PlayChrome } from './PlayChrome'
import { ReportButton } from './ReportButton'
import { useCombo } from './useCombo'
import { useListenSession } from './useListenSession'
import { useNpc } from './useNpc'
import type { RoundProps, Status } from './types'

export function SpellRound({ config, questions, onExit, onFinish, progress }: RoundProps<SpellQuestion>) {
  const [index, setIndex] = useState(0)
  const [selection, setSelection] = useState<SpellSelection>(emptySpellSelection)
  const [firstSelection, setFirstSelection] = useState<SpellSelection | null>(null)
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
  const target = question.target
  const answered = status !== 'asking'
  const isLast = index === questions.length - 1
  const lastOfRound = progress ? progress.index === progress.total - 1 : isLast
  const complete = spellComplete(selection, target)
  const preview = spellText(selection, target)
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

  function pick(patch: Partial<SpellSelection>) {
    if (answered) return
    setSelection((prev) => ({ ...prev, ...patch }))
  }

  function record(firstTry: boolean, first: SpellSelection, solved: boolean, points: number, attemptsUsed: 1 | 2 | 3 | 4) {
    const chosen = spellText(first, target) ?? '未完成'
    setResults((prev) => [
      ...prev,
      {
        id: target.id,
        label: target.pinyin,
        expected: target.pinyin,
        chosen,
        correct: firstTry,
        points,
        timedOut: timedOut || undefined
      }
    ])
    setAttempts((prev) => [
      ...prev,
      {
        ts: Date.now(),
        level: 3,
        syllableId: target.id,
        base: target.base,
        initial: target.initial,
        final: target.final,
        tone: target.tone,
        chosenTone: first.tone ?? 0,
        chosenInitial: first.initial ?? undefined,
        chosenFinal: first.final ?? undefined,
        // 补弱项错因判定：介母错因（三拼）与整词 base 错因（整体认读）
        chosenMedial: first.medial ?? undefined,
        chosenWhole: first.whole ?? undefined,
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

  function confirm() {
    if (answered || !complete) return

    const first = firstSelection ?? { ...selection }
    if (firstSelection === null) setFirstSelection({ ...selection })

    if (spellCorrect(selection, target)) {
      const firstTry = !timedOut && spellCorrect(first, target)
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
    const errorType = spellErrorType(selection, target)
    setWrong(nextWrong)
    combo.miss()
    playError()

    if (nextWrong >= 3) {
      setStatus('revealed')
      setEarned(0)
      setSelection(correctSpellSelection(target))
      npc.reveal({
        questionId: target.id,
        errorType,
        hintLevel: 3,
        tone: target.tone
      })
      record(false, first, false, 0, 4)
      return
    }

    npc.request({
      questionId: target.id,
      errorType,
      hintLevel: nextWrong,
      tone: target.tone
    })
  }

  function requestHint() {
    if (answered) return
    setHintRequested(true)
    npc.request({
      questionId: target.id,
      errorType: target.whole ? 'whole' : 'tone',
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
    setSelection(emptySpellSelection())
    setFirstSelection(null)
    setWrong(0)
    setEarned(null)
    setStatus('asking')
    setHintRequested(false)
    listen.reset()
    npc.reset()
  }

  const toneOptions = (question.toneOptions ?? [1, 2, 3, 4]).map(String)
  const initialOptions = question.initialOptions ?? []
  const medialOptions = question.medialOptions ?? []
  const finalOptions = question.finalOptions ?? []
  const wholeOptions = question.wholeOptions ?? []

  return (
    <PlayChrome
      index={progress?.index ?? index}
      total={progress?.total ?? questions.length}
      mode={3}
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
            <button className="primary-btn grow" onClick={confirm} disabled={!complete}>
              检查拼写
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
          <p className="question-title">听音节，把声母、韵母和声调拼起来。</p>
          <ReportButton
            key={index}
            draft={{
              mode: 3,
              questionId: target.id,
              label: target.pinyin,
              base: target.base,
              initial: target.initial,
              final: target.final,
              tone: target.tone,
              detail: target.whole ? '整体认读' : target.triple ? '三拼' : undefined,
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
        {answered && earned !== null && earned > 0 && (
          <span className="points-chip">+{earned} 分</span>
        )}
      </div>

      <div className={`preview-box spell-preview ${preview ? '' : 'is-empty'} ${preview && selection.tone !== null ? `tone-${selection.tone}` : ''}`}>
        {preview ?? '把下面的卡片拼成你听到的音节'}
      </div>

      <div className="option-groups">
        {target.whole ? (
          <>
            <OptionGroup
              label="整体认读"
              hint="整张卡片一起用"
              options={wholeOptions}
              selected={selection.whole}
              disabled={answered}
              onPick={(value) => pick({ whole: value })}
            />
            <OptionGroup
              label="声调"
              options={toneOptions}
              selected={selection.tone === null ? null : String(selection.tone)}
              disabled={answered}
              onPick={(value) => pick({ tone: Number(value) as Tone })}
              display={(value) => TONE_NAMES[Number(value)]}
            />
          </>
        ) : (
          <>
            <OptionGroup
              label="声母"
              hint="可以没有声母"
              options={initialOptions}
              selected={selection.initial}
              disabled={answered}
              onPick={(value) => pick({ initial: value })}
            />
            {target.triple && (
              <OptionGroup
                label="介母"
                options={medialOptions}
                selected={selection.medial}
                disabled={answered}
                onPick={(value) => pick({ medial: value })}
              />
            )}
            <OptionGroup
              label="韵母"
              options={finalOptions}
              selected={selection.final}
              disabled={answered}
              onPick={(value) => pick({ final: value })}
            />
            <OptionGroup
              label="声调"
              options={toneOptions}
              selected={selection.tone === null ? null : String(selection.tone)}
              disabled={answered}
              onPick={(value) => pick({ tone: Number(value) as Tone })}
              display={(value) => TONE_NAMES[Number(value)]}
            />
          </>
        )}
      </div>

      {answered && (
        <>
          <div className="answer-strip">
            <span>正确拼写</span>
            <strong className={`tone-${target.tone}`}>{target.pinyin}</strong>
          </div>
          <div className="breakdown">
            {target.whole ? (
              <>
                <span>整体认读</span>
                <span>{target.base}</span>
                <span>{TONE_NAMES[target.tone]}</span>
              </>
            ) : (
              <>
                <span>声母 {target.initial || '零'}</span>
                {target.triple && <span>介母 {target.medial}</span>}
                <span>韵母 {target.triple ? target.finalPart : target.final}</span>
                <span>{TONE_NAMES[target.tone]}</span>
              </>
            )}
          </div>
          {target.umlaut && <p className="teaching-note">ü 遇到 j、q、x，两点要摘掉。</p>}
        </>
      )}

      <NpcBubble
        reply={npc.reply}
        fallback={answered ? undefined : '先听开头和结尾，再补上声调。'}
      />
    </PlayChrome>
  )
}
