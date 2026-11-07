import type { RoundConfig, ToneQuestion } from './adaptive'
import type { Attempt } from './progress'
import { pointsFor } from './score'
import { TONE_NAMES, type Tone } from './tone'

export const ADVENTURE_MAX_HP = 3

export type AdventurePhase = 'asking' | 'running' | 'won' | 'lost'

export type AdventureResult = {
  id: string
  label: string
  expected: string
  chosen: string
  correct: boolean
  points: number
}

export type AdventureRun = {
  phase: AdventurePhase
  checkpoint: number
  total: number
  hp: number
  maxHp: number
  results: AdventureResult[]
  attempts: Attempt[]
}

export type AdventureSummary = {
  config: RoundConfig
  results: AdventureResult[]
  attempts: Attempt[]
  score: number
}

function clampHp(maxHp: number): number {
  if (!Number.isInteger(maxHp) || maxHp < 1) return ADVENTURE_MAX_HP
  return maxHp
}

export function createAdventureRun(
  questions: ToneQuestion[],
  _config: RoundConfig,
  maxHp = ADVENTURE_MAX_HP
): AdventureRun {
  const hp = clampHp(maxHp)
  return {
    phase: 'asking',
    checkpoint: 0,
    total: questions.length,
    hp,
    maxHp: hp,
    results: [],
    attempts: []
  }
}

type CheckpointAnswer = {
  run: AdventureRun
  question: ToneQuestion
  chosen: Tone
}

function recordAnswer(run: AdventureRun, question: ToneQuestion, chosen: Tone, points: number, correct: boolean): void {
  const target = question.target
  run.results.push({
    id: target.id,
    label: target.pinyin,
    expected: TONE_NAMES[target.tone],
    chosen: TONE_NAMES[chosen],
    correct,
    points
  })
  run.attempts.push({
    ts: Date.now(),
    level: 1,
    syllableId: target.id,
    base: target.base,
    initial: target.initial,
    final: target.final,
    tone: target.tone,
    chosenTone: chosen,
    correctFirstTry: correct,
    hintUsed: !correct
  })
}

/**
 * 在某个检查点回答一次。
 * - 非 asking 阶段：原样返回。
 * - 答对：记 10/5 分，推进到下一检查点；最后一个检查点进入 won。
 * - 答错：扣 1 血；血耗尽则记录 0 分结果并进入 lost。
 */
export function answerCheckpoint(run: AdventureRun, question: ToneQuestion, chosen: Tone): AdventureRun {
  if (run.phase !== 'asking') return run

  const next: AdventureRun = {
    ...run,
    results: run.results.slice(),
    attempts: run.attempts.slice()
  }

  if (chosen === question.target.tone) {
    const firstTry = next.hp === next.maxHp
    const points = pointsFor({ firstTry, solved: true })
    recordAnswer(next, question, chosen, points, firstTry)
    next.checkpoint += 1
    next.phase = next.checkpoint >= next.total ? 'won' : 'asking'
    return next
  }

  next.hp -= 1
  if (next.hp <= 0) {
    recordAnswer(next, question, chosen, 0, false)
    next.phase = 'lost'
    return next
  }
  return next
}

export function adventureSummary(run: AdventureRun, config: RoundConfig): AdventureSummary {
  const score = run.results.reduce((total, result) => total + result.points, 0)
  return {
    config,
    results: run.results,
    attempts: run.attempts,
    score
  }
}
