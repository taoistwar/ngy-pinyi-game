import { BY_BASE, SYLLABLES, type Syllable } from '../data/syllables'
import { WORDS, type Word } from '../data/words'
import { caseBases, type CaseId } from './cases'
import type { Difficulty } from './difficulty'
import type { Progress } from './progress'
import {
  shuffle,
  spellOptionsFor,
  toneOptionsFor,
  type Question,
  type SpellQuestion,
  type ToneQuestion,
  type WordQuestion
} from './question-options'

// 选项构造与 4 个 Question 类型已抽到纯叶子 `question-options.ts`；
// 这里重新导出，保持 `ToneRound`/`SpellRound`/`MoleRush` 等现有 import 不变。
export type { Question, SpellQuestion, ToneQuestion, WordQuestion }

export type Mode = 1 | 2 | 3
export type Filter = 'all' | 'simple' | 'compound' | 'nasal' | 'triple' | 'whole'

export type RoundConfig = {
  mode: Mode
  count: number
  filter: Filter
  daily?: boolean
  difficulty?: Difficulty
  caseId?: CaseId
  /** 只挂案件故事与线索，不写案件星级（今日悬案用它）。 */
  storyId?: CaseId
  /** 补弱项轮次：只从孩子当前未掌握的错项池选题（由 Home「调调的挑战」入口触发）。 */
  mastery?: boolean
}

export const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'simple', label: '单韵母' },
  { id: 'compound', label: '复韵母' },
  { id: 'nasal', label: '鼻韵母' },
  { id: 'triple', label: '三拼' },
  { id: 'whole', label: '整体认读' }
]

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function weightedPick<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let cursor = Math.random() * total
  for (let i = 0; i < items.length; i += 1) {
    cursor -= weights[i]
    if (cursor <= 0) return items[i]
  }
  return items[items.length - 1]
}

function matchesFilter(syllable: Syllable, filter: Filter): boolean {
  if (filter === 'all') return true
  if (filter === 'whole') return syllable.whole
  if (syllable.whole) return false
  if (filter === 'triple') return syllable.triple
  return syllable.group === filter && !syllable.triple
}

function baseStats(progress: Progress, base: string) {
  const related = progress.attempts
    .filter((attempt) => attempt.base === base)
    .slice(-20)
  const errors = related.filter((attempt) => !attempt.correctFirstTry).length
  const last3 = related.slice(-3)
  const mastered = last3.length === 3 && last3.every((attempt) => attempt.correctFirstTry)
  return {
    seen: related.length > 0,
    errorRate: related.length ? errors / related.length : 0,
    mastered
  }
}

function baseWeight(progress: Progress, base: string): number {
  const stats = baseStats(progress, base)
  return clamp(1 + 3 * stats.errorRate - (stats.mastered ? 0.7 : 0), 0.3, 5)
}

function sampleBases(bases: string[], count: number, progress: Progress): string[] {
  const picked: string[] = []
  const remaining = new Set(bases)
  const fresh = shuffle(bases.filter((base) => !baseStats(progress, base).seen))
  const freshQuota = Math.min(fresh.length, Math.ceil(count * 0.3))

  for (let i = 0; i < freshQuota && picked.length < count; i += 1) {
    picked.push(fresh[i])
    remaining.delete(fresh[i])
  }

  const weights = new Map(bases.map((base) => [base, baseWeight(progress, base)] as const))
  while (picked.length < count && remaining.size > 0) {
    const candidates = Array.from(remaining)
    const chosen = weightedPick(
      candidates,
      candidates.map((base) => weights.get(base) ?? 1)
    )
    picked.push(chosen)
    remaining.delete(chosen)
  }

  return picked
}

function pickTargetTone(base: string, progress: Progress): Syllable {
  const group = BY_BASE.get(base)
  if (!group || group.length === 0) {
    throw new Error(`Unknown syllable base: ${base}`)
  }
  const weights = group.map((syllable) => {
    const related = progress.attempts
      .filter((attempt) => attempt.syllableId === syllable.id)
      .slice(-10)
    const errors = related.filter((attempt) => !attempt.correctFirstTry).length
    const errorRate = related.length ? errors / related.length : 0
    return 1 + 3 * errorRate
  })
  return weightedPick(group, weights)
}

function buildToneQuestion(base: string, progress: Progress): ToneQuestion {
  const target = pickTargetTone(base, progress)
  return {
    kind: 'tone',
    target,
    options: toneOptionsFor(base, target)
  }
}

export function buildSpellQuestion(
  base: string,
  progress: Progress,
  difficulty?: Difficulty
): SpellQuestion {
  const target = pickTargetTone(base, progress)
  return {
    kind: 'spell',
    target,
    ...spellOptionsFor(target, difficulty)
  }
}

function wordWeight(word: Word, progress: Progress): number {
  const related = progress.attempts.filter((attempt) => attempt.wordId === word.id).slice(-20)
  const errors = related.filter((attempt) => !attempt.correctFirstTry).length
  const errorRate = related.length ? errors / related.length : 0
  return clamp(1 + 3 * errorRate, 0.5, 5)
}

function sampleWords(count: number, progress: Progress): Word[] {
  const picked: Word[] = []
  const remaining = new Set(WORDS)
  const fresh = shuffle(
    WORDS.filter((word) => !progress.attempts.some((attempt) => attempt.wordId === word.id))
  )
  const freshQuota = Math.min(fresh.length, Math.ceil(count * 0.3))

  for (let i = 0; i < freshQuota && picked.length < count; i += 1) {
    picked.push(fresh[i])
    remaining.delete(fresh[i])
  }

  while (picked.length < count && remaining.size > 0) {
    const candidates = Array.from(remaining)
    const chosen = weightedPick(
      candidates,
      candidates.map((word) => wordWeight(word, progress))
    )
    picked.push(chosen)
    remaining.delete(chosen)
  }

  return picked
}

export function buildRound(config: RoundConfig, progress: Progress): Question[] {
  if (config.mode === 2) {
    return sampleWords(config.count, progress).map((word) => ({ kind: 'word', word }))
  }

  let poolBases: string[]
  const poolCase = config.caseId ?? config.storyId
  if (poolCase) {
    poolBases = caseBases(poolCase)
  } else {
    const filtered = new Set<string>()
    for (const syllable of SYLLABLES) {
      if (matchesFilter(syllable, config.filter)) filtered.add(syllable.base)
    }
    poolBases = Array.from(filtered)
  }
  const bases = sampleBases(poolBases, config.count, progress)

  return bases.map((base) =>
    config.mode === 1
      ? buildToneQuestion(base, progress)
      : buildSpellQuestion(base, progress, config.difficulty)
  )
}

export function questionSyllable(question: Question): Syllable | null {
  if (question.kind === 'tone' || question.kind === 'spell') return question.target
  return null
}
