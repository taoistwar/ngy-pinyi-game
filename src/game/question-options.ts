// 纯叶子模块：拼音「选项构造」共享层。
// 只依赖 data/*（叶子数据）与 difficulty 类型；不 import progress / adaptive / screens / components。
// adaptive.ts（普通轮选题）与 mastery-round.ts（补弱项选题）共同 import 本模块，
// 避免把选项逻辑各写一份导致困难档易混声母等日后漂移（见设计文档 Alternatives Option F / M1）。

import {
  BY_BASE,
  FINAL_OPTIONS,
  INITIAL_OPTIONS,
  MEDIAL_OPTIONS,
  TRIPLE_FINAL_OPTIONS,
  WHOLE_BASES,
  type Syllable
} from '../data/syllables'
import type { Word } from '../data/words'
import type { Difficulty } from './difficulty'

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

export function shuffle<T>(items: T[]): T[] {
  const copy = items.slice()
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function pickOptions<T>(correct: T, pool: T[], count: number): T[] {
  const options: T[] = [correct]
  for (const candidate of shuffle(pool)) {
    if (options.length >= count) break
    if (!options.includes(candidate)) options.push(candidate)
  }
  return shuffle(options)
}

// 困难档易混声母表：把 b/p、d/t、g/k、j/q/x、zh/ch/sh/z/c/s、n/l、f/h 等易混声母混进选项。
export const CONFUSABLE_INITIALS: Record<string, string[]> = {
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

export function hardInitialOptions(correct: string): string[] {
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

/** 声调题选项：该 base 的全部带调音节按声调升序；base 未知时回退到 [fallback]（调用方传 target）。 */
export function toneOptionsFor(base: string, fallback?: Syllable): Syllable[] {
  return (BY_BASE.get(base) ?? (fallback ? [fallback] : [])).slice().sort((a, b) => a.tone - b.tone)
}

/**
 * 拼写题选项（不含 target 与 kind）：
 * - 整体认读：wholeOptions(4) + toneOptions
 * - 三拼：initialOptions(困难档用易混声母) + medialOptions + finalOptions(4) + toneOptions
 * - 二拼：initialOptions + finalOptions(4) + toneOptions
 */
export function spellOptionsFor(
  target: Syllable,
  difficulty?: Difficulty
): Omit<SpellQuestion, 'kind' | 'target'> {
  if (target.whole) {
    return {
      wholeOptions: pickOptions(target.base, WHOLE_BASES, 4),
      toneOptions: [1, 2, 3, 4]
    }
  }

  if (target.triple) {
    return {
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
    initialOptions:
      difficulty === 'hard'
        ? hardInitialOptions(target.initial)
        : pickOptions(target.initial, INITIAL_OPTIONS, 4),
    finalOptions: pickOptions(target.final, FINAL_OPTIONS, 4),
    toneOptions: [1, 2, 3, 4]
  }
}
