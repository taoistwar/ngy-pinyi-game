import {
  BY_BASE,
  FINAL_OPTIONS,
  INITIAL_OPTIONS,
  MEDIAL_OPTIONS,
  SYLLABLES,
  TRIPLE_FINAL_OPTIONS,
  WHOLE_BASES,
  type Syllable
} from '../data/syllables'
import { WORDS, type Word } from '../data/words'
import { caseBases, type CaseId } from './cases'
import type { Difficulty } from './difficulty'
import type { Progress } from './progress'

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
}

export type ToneQuestion = {
  kind: 'tone'
  target: Syllable
  options: Syllable[]
}

export type WordQuestion = {
  kind: 'word'
  word: Word
}

export type SpellQuestion = {
  kind: 'spell'
  target: Syllable
  wholeOptions?: string[]
  initialOptions?: string[]
  medialOptions?: string[]
  finalOptions?: string[]
  toneOptions?: number[]
}

export type Question = ToneQuestion | WordQuestion | SpellQuestion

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

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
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

function pickOptions<T>(correct: T, pool: T[], count: number): T[] {
  const options: T[] = [correct]
  for (const candidate of shuffle(pool)) {
    if (options.length >= count) break
    if (!options.includes(candidate)) options.push(candidate)
  }
  return shuffle(options)
}

function buildToneQuestion(base: string, progress: Progress): ToneQuestion {
  const target = pickTargetTone(base, progress)
  return {
    kind: 'tone',
    target,
    options: (BY_BASE.get(base) ?? [target]).slice().sort((a, b) => a.tone - b.tone)
  }
}

const CONFUSABLE_INITIALS: Record<string, string[]> = {
  b: ['p'],
  p: ['b'],
  d: ['t'],
  t: ['d'],
  g: ['k'],
  k: ['g'],
  j: ['q'],
  q: ['j'],
  x: ['q'],
  zh: ['z', 'ch'],
  ch: ['c', 'zh'],
  sh: ['s', 'ch'],
  z: ['zh', 'c'],
  c: ['z', 'ch'],
  s: ['sh', 'z'],
  n: ['l'],
  l: ['n'],
  f: ['h'],
  h: ['f']
}

function hardInitialOptions(correct: string): string[] {
  const options = [correct]
  for (const item of shuffle(CONFUSABLE_INITIALS[correct] ?? [])) {
    if (options.length >= 2) break
    if (!options.includes(item)) options.push(item)
  }
  for (const item of shuffle(INITIAL_OPTIONS)) {
    if (options.length >= 4) break
    if (!options.includes(item)) options.push(item)
  }
  return shuffle(options)
}

export function buildSpellQuestion(
  base: string,
  progress: Progress,
  difficulty?: Difficulty
): SpellQuestion {
  const target = pickTargetTone(base, progress)

  if (target.whole) {
    return {
      kind: 'spell',
      target,
      wholeOptions: pickOptions(target.base, WHOLE_BASES, 4),
      toneOptions: [1, 2, 3, 4]
    }
  }

  if (target.triple) {
    return {
      kind: 'spell',
      target,
      initialOptions:
        difficulty === 'hard'
          ? hardInitialOptions(target.initial)
          : pickOptions(target.initial, INITIAL_OPTIONS, 4),
      medialOptions: shuffle(MEDIAL_OPTIONS),
      finalOptions: pickOptions(target.finalPart, TRIPLE_FINAL_OPTIONS, 4),
      toneOptions: [1, 2, 3, 4]
    }
  }

  return {
    kind: 'spell',
    target,
    initialOptions:
      difficulty === 'hard'
        ? hardInitialOptions(target.initial)
        : pickOptions(target.initial, INITIAL_OPTIONS, 4),
    finalOptions: pickOptions(target.final, FINAL_OPTIONS, 4),
    toneOptions: [1, 2, 3, 4]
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
