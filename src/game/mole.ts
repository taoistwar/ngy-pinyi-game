import type { Syllable } from '../data/syllables'
import type { ToneQuestion } from './adaptive'
import { difficultyOf, rulesFor, type Difficulty } from './difficulty'
import type { Attempt } from './progress'
import type { QuestionResult } from './round'
import { markTone, TONE_NAMES, type Tone } from './tone'

export const MOLE_HOLES = 5
export const MOLE_TURNS = 8
export const MOLE_CARD_COUNT = 3
export const MOLE_REST_MS = 600
export const MOLE_HIT_MS = 420

const UP_MS: Record<Difficulty, number> = { easy: 3600, normal: 2600, hard: 1800 }

export type MolePace = { upMs: number; speechRate: number }

export function molePace(value: Difficulty | undefined): MolePace {
  const difficulty = difficultyOf(value)
  return { upMs: UP_MS[difficulty], speechRate: rulesFor(difficulty).speechRate }
}

export type MoleCard = {
  hole: number
  base: string
  tone: Tone
  pinyin: string
  syllable: Syllable
}

export type MoleTurn = {
  index: number
  target: MoleCard
  cards: MoleCard[]
}

function unit(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(Math.max(value, 0), 0.999999)
}

function holeOrder(rand: () => number): number[] {
  const holes = Array.from({ length: MOLE_HOLES }, (_, index) => index)
  for (let index = MOLE_HOLES - 1; index > 0; index -= 1) {
    const swap = Math.floor(unit(rand()) * (index + 1))
    const kept = holes[index]
    holes[index] = holes[swap]
    holes[swap] = kept
  }
  return holes
}

export function moleTurn(
  question: ToneQuestion,
  index: number,
  rand: () => number = Math.random
): MoleTurn {
  const safeIndex = Number.isInteger(index) && index >= 0 ? index : 0
  const target = question.target
  const distractors = question.options
    .filter((item) => item.id !== target.id)
    .slice(0, MOLE_CARD_COUNT - 1)
  const holes = holeOrder(rand)
  const cards: MoleCard[] = [target, ...distractors].map((syllable, position) => ({
    hole: holes[position],
    base: syllable.base,
    tone: syllable.tone,
    pinyin: markTone(syllable.base, syllable.tone),
    syllable
  }))
  return { index: safeIndex, target: cards[0], cards }
}

export function moleScore(streak: number): number {
  const safe = Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0
  return 5 + Math.min(safe, 5)
}

export type MoleVerdict = { title: string; line: string }

export function moleVerdict(hits: number, turns: number): MoleVerdict {
  const rate = turns > 0 ? hits / turns : 0
  if (rate >= 1) return { title: '金牌侦探', line: '每只都没跑掉，耳朵真灵！' }
  if (rate >= 0.6) return { title: '熟练侦探', line: '大部分都敲中了，再玩一局就能全抓到。' }
  return { title: '见习侦探', line: '先听清声调再出手，下一只一定跑不掉。' }
}

export type MoleOutcome = {
  target: Syllable
  /** 第一次敲错的声调；一下都没敲时为 null。 */
  chosenTone: Tone | null
  /** 敲错的不同牌数（最多 MOLE_CARD_COUNT - 1 张干扰牌）。 */
  wrongTaps?: number
  hit: boolean
  escaped: boolean
  points: number
  difficulty?: Difficulty
}

export function moleRecord(outcome: MoleOutcome): { attempt: Attempt; result: QuestionResult } {
  const { target, chosenTone, hit, escaped, points, difficulty } = outcome
  const wrongTaps = outcome.wrongTaps ?? (chosenTone === null ? 0 : 1)
  const firstTry = hit && !escaped && wrongTaps === 0
  const attempt: Attempt = {
    ts: Date.now(),
    level: 1,
    syllableId: target.id,
    base: target.base,
    initial: target.initial,
    final: target.final,
    tone: target.tone,
    chosenTone: chosenTone ?? target.tone,
    difficulty,
    correctFirstTry: firstTry,
    hintUsed: !firstTry,
    // mastery 与速度分布都按 attemptsUsed 分桶，缺省会被当成升级前的旧数据跳过。
    attemptsUsed: (hit ? Math.min(wrongTaps + 1, MOLE_CARD_COUNT) : 4) as Attempt['attemptsUsed'],
    npcUsed: false,
    timedOut: escaped
  }
  const result: QuestionResult = {
    id: target.id,
    label: target.pinyin,
    expected: TONE_NAMES[target.tone],
    chosen: chosenTone !== null ? TONE_NAMES[chosenTone] : hit ? TONE_NAMES[target.tone] : '没敲中',
    correct: firstTry,
    points,
    timedOut: escaped || undefined
  }
  return { attempt, result }
}