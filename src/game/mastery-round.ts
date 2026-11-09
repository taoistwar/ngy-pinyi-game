// 补弱项轮次选题：从 MasteryState 的 active 错项池里按严重度×近期度加权出题。
// 纯叶子：只依赖 data/* + difficulty + progress + question-options + mastery；不 import adaptive / screens。

import { BY_BASE, type Syllable } from '../data/syllables'
import { WORDS } from '../data/words'
import type { Difficulty } from './difficulty'
import type { Attempt, MasteryState, Progress } from './progress'
import { activeMasteryKeys } from './mastery'
import {
  type Question,
  type SpellQuestion,
  type ToneQuestion,
  spellOptionsFor,
  toneOptionsFor
} from './question-options'

function lookupSyllable(base: string, tone: number): Syllable | null {
  const group = BY_BASE.get(base)
  if (!group || group.length === 0) return null
  return group.find((s) => s.tone === tone) ?? null
}

function wordPart(wordId: string, partIndex: number): { base: string; tone: number } | null {
  const word = WORDS.find((w) => w.id === wordId)
  return word?.parts[partIndex] ?? null
}

/** 错项 key → Question（反推题目）。未知 key / 未知 base → null。 */
export function masteryQuestionFor(key: string, difficulty?: Difficulty): Question | null {
  // `${base}_tone_${tone}`
  const toneMatch = /^(.+)_tone_(\d)$/.exec(key)
  if (toneMatch) {
    const base = toneMatch[1]
    const tone = Number(toneMatch[2])
    const target = lookupSyllable(base, tone)
    if (!target) return null
    return { kind: 'tone', target, options: toneOptionsFor(base, target) }
  }

  // `word_${wordId}_${partIndex}`
  const wordMatch = /^word_(.+)_\d+$/.exec(key)
  if (wordMatch) {
    const partIndex = Number(key.split('_').pop())
    const part = wordPart(wordMatch[1], partIndex)
    if (!part) return null
    const target = lookupSyllable(part.base, part.tone)
    if (!target) return null
    return { kind: 'tone', target, options: toneOptionsFor(part.base, target) }
  }

  // `${base}_spell_${block}`
  const spellMatch = /^(.+)_spell_(initial|medial|tone|final|whole)$/.exec(key)
  if (spellMatch) {
    const base = spellMatch[1]
    const group = BY_BASE.get(base)
    if (!group || group.length === 0) return null
    const target = group[Math.floor(Math.random() * group.length)]
    return { kind: 'spell', target, ...spellOptionsFor(target, difficulty) }
  }

  return null
}

function extractBase(key: string): string {
  const tone = key.match(/^(.+)_tone_\d$/)?.[1]
  if (tone) return tone
  const spell = key.match(/^(.+)_spell_(?:initial|medial|tone|final|whole)$/)?.[1]
  if (spell) return spell
  const word = key.match(/^word_(.+)_\d+$/)?.[1]
  if (word) {
    const partIdx = Number(key.split('_').pop())
    return WORDS.find((w) => w.id === word)?.parts[partIdx]?.base ?? word
  }
  return key
}

function severityFor(base: string, attempts: Attempt[]): number {
  const related = attempts
    .filter((a) => a.base === base && a.attemptsUsed !== undefined)
    .slice(-5)
  if (related.length === 0) return 2
  return (related[related.length - 1].attemptsUsed ?? 2) as number
}

/**
 * 补弱项选题：只从 active 错项池里出，权重 = 严重度 × 近期度（lastErrorSession 越大越近）。
 * 池不足 count 条时，用同 base 全声调补足，仍不足则循环池内题目。
 */
export function buildMasteryRound(
  mastery: MasteryState,
  count: number,
  progress: Progress,
  difficulty?: Difficulty
): Question[] {
  const active = activeMasteryKeys(mastery)
  if (active.length === 0 || count <= 0) return []

  const entries = active.map((key) => {
    const base = extractBase(key)
    const entry = mastery[key]!
    const weight = severityFor(base, progress.attempts) * (entry.lastErrorSession + 1)
    return { key, weight }
  })

  // weighted sampling without replacement
  const remaining = [...entries]
  const picked: string[] = []
  for (let i = 0; i < count && remaining.length > 0; i++) {
    const total = remaining.reduce((sum, e) => sum + e.weight, 0)
    let cursor = Math.random() * total
    let chosenIdx = remaining.length - 1
    for (let j = 0; j < remaining.length; j++) {
      cursor -= remaining[j].weight
      if (cursor <= 0) {
        chosenIdx = j
        break
      }
    }
    picked.push(remaining[chosenIdx].key)
    remaining.splice(chosenIdx, 1)
  }

  const questions: Question[] = picked
    .map((key) => masteryQuestionFor(key, difficulty))
    .filter((q): q is Question => q !== null)

  // top up: all tones for bases in pool
  if (questions.length < count) {
    const basesInPool = new Set(
      picked.map((k) => k.match(/^(.+)_tone_\d$/)?.[1]).filter((b): b is string => b !== undefined)
    )
    for (const base of basesInPool) {
      if (questions.length >= count) break
      const group = BY_BASE.get(base)
      if (!group) continue
      for (const s of group) {
        if (questions.length >= count) break
        const key = `${base}_tone_${s.tone}`
        if (mastery[key]?.state === 'active') continue
        const q = masteryQuestionFor(key, difficulty)
        if (q) questions.push(q)
      }
    }
  }

  // cycle if still short
  let i = 0
  while (questions.length < count && picked.length > 0) {
    const q = masteryQuestionFor(picked[i % picked.length], difficulty)
    if (q) questions.push(q)
    i++
  }

  return questions.slice(0, count)
}

export type { Question as MasteryQuestion }
