import type { Attempt } from './progress'
import { TONE_NAMES } from './tone'

export type ToneStat = {
  tone: number
  total: number
  correct: number
}

export type KeyStat = {
  key: string
  total: number
  wrong: number
}

export type ConfusionStat = {
  target: number
  chosen: number
  count: number
}

export type Report = {
  total: number
  correct: number
  rate: number
  byTone: ToneStat[]
  topInitials: KeyStat[]
  topFinals: KeyStat[]
  confusions: ConfusionStat[]
}

export function accuracy(attempts: Attempt[]): { total: number; correct: number; rate: number } {
  const total = attempts.length
  const correct = attempts.filter((a) => a.correctFirstTry).length
  return { total, correct, rate: total ? correct / total : 0 }
}

function rank(map: Map<string, { total: number; wrong: number }>): KeyStat[] {
  return Array.from(map.entries())
    .map(([key, value]) => ({ key, ...value }))
    .filter((item) => item.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.total - a.total)
    .slice(0, 5)
}

export function computeReport(attempts: Attempt[]): Report {
  const { total, correct, rate } = accuracy(attempts)

  const toneMap = new Map<number, ToneStat>()
  for (const tone of [1, 2, 3, 4, 0]) {
    toneMap.set(tone, { tone, total: 0, correct: 0 })
  }
  const initials = new Map<string, { total: number; wrong: number }>()
  const finals = new Map<string, { total: number; wrong: number }>()
  const confusionMap = new Map<string, ConfusionStat>()

  for (const attempt of attempts) {
    const toneStat = toneMap.get(attempt.tone)
    if (toneStat) {
      toneStat.total += 1
      if (attempt.correctFirstTry) toneStat.correct += 1
    }

    const initialKey = attempt.initial || '零声母'
    const initialStat = initials.get(initialKey) ?? { total: 0, wrong: 0 }
    initialStat.total += 1
    if (!attempt.correctFirstTry) initialStat.wrong += 1
    initials.set(initialKey, initialStat)

    const finalKey = attempt.final
    const finalStat = finals.get(finalKey) ?? { total: 0, wrong: 0 }
    finalStat.total += 1
    if (!attempt.correctFirstTry) finalStat.wrong += 1
    finals.set(finalKey, finalStat)

    if (attempt.level === 1 && attempt.chosenTone !== attempt.tone) {
      const key = `${attempt.tone}_${attempt.chosenTone}`
      const stat = confusionMap.get(key) ?? {
        target: attempt.tone,
        chosen: attempt.chosenTone,
        count: 0
      }
      stat.count += 1
      confusionMap.set(key, stat)
    }
  }

  return {
    total,
    correct,
    rate,
    byTone: Array.from(toneMap.values()).filter((item) => item.total > 0),
    topInitials: rank(initials),
    topFinals: rank(finals),
    confusions: Array.from(confusionMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }
}

export function toneName(tone: number): string {
  return TONE_NAMES[tone] ?? `${tone}声`
}

export function starsFor(rate: number): number {
  if (rate >= 0.9) return 3
  if (rate >= 0.7) return 2
  if (rate >= 0.5) return 1
  return 0
}

