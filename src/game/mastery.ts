// 个人错项（mastery）状态机核心。
// 纯叶子：只依赖 data/*（反查音节）与 progress 类型；不 import adaptive / screens / components。
//
// 职责：
// - errorKeysForAttempt：从一个 Attempt 反推"错项 key"（答错时登记用的 key 集合）
// - registerRoundSettlements：一局结算时批量更新 MasteryState（active 登记 / learned 推进 / 软上限）
// - activeMasteryCount / activeMasteryKeys：供 Home 卡片显隐（池 < 5 隐藏）
//
// 三类错项 key（与 syllableId 编码对齐）：
// - 声调题   `${base}_tone_${target.tone}`            （目标声调维度）
// - 词题     `word_${wordId}_${partIndex}`             （syllableId = word_${wordId}_${i}）
// - 拼写题   `${base}_spell_${errorBlock}`             （errorBlock 取"第一块错"，优先级 initial>medial>tone>final）

import { BY_BASE } from '../data/syllables'
import type { Syllable } from '../data/syllables'
import type { Attempt, MasteryEntry, MasteryState } from './progress'

const MAX_ACTIVE = 200
const MAX_LEARNED = 100
const LEARN_STREAK = 3

/** 从 attempt 反查目标音节（拼写题推导 errorBlock 需要 target 的 medial/whole/triple）。 */
function lookupTarget(attempt: Attempt): Syllable | null {
  const group = BY_BASE.get(attempt.base)
  if (!group) return null
  return group.find((s) => s.tone === attempt.tone) ?? null
}

/** 拼写题"第一块错"：优先级 initial > medial > tone > final（whole 题按 whole/tone）。
 *  chosen* 字段缺省 = 该块选对了；只比较有值的块。 */
function spellErrorBlock(attempt: Attempt): 'whole' | 'initial' | 'medial' | 'tone' | 'final' | null {
  const target = lookupTarget(attempt)
  if (!target) return null

  if (target.whole) {
    if (attempt.chosenWhole !== undefined && attempt.chosenWhole !== target.base) return 'whole'
    if (attempt.chosenTone !== undefined && attempt.chosenTone !== target.tone) return 'tone'
    return null
  }

  if (attempt.chosenInitial !== undefined && attempt.chosenInitial !== target.initial) return 'initial'
  if (target.triple && attempt.chosenMedial !== undefined && attempt.chosenMedial !== target.medial) {
    return 'medial'
  }
  if (attempt.chosenTone !== undefined && attempt.chosenTone !== target.tone) return 'tone'
  const expectedFinal = target.triple ? target.finalPart : target.final
  if (attempt.chosenFinal !== undefined && attempt.chosenFinal !== expectedFinal) return 'final'
  return null
}

function wordPartIndex(attempt: Attempt): number | null {
  if (attempt.wordId === undefined) return null
  const match = /^word_(.+)_(\d+)$/.exec(attempt.syllableId)
  return match ? Number(match[2]) : null
}

/** 答错时该 attempt 要登记的错项 key（0 个、1 个或多个 part）。
 *  过滤掉：用了提示(npcUsed)、超时(timedOut)、旧数据(attemptsUsed 缺省)、首答对、声调题选了轻声。 */
export function errorKeysForAttempt(attempt: Attempt): string[] {
  if (attempt.attemptsUsed === undefined) return []
  if (attempt.attemptsUsed < 2) return []
  if (attempt.npcUsed || attempt.timedOut) return []

  if (attempt.level === 1) {
    if (attempt.chosenTone === 0) return [] // 轻声非有效目标声调，无法反推正确音节
    return [`${attempt.base}_tone_${attempt.tone}`]
  }

  if (attempt.level === 2) {
    // 只有"该 part 首答错"才登记（词级 attemptsUsed 仅作严重度权重，不决定哪个 part 进池）
    const partIndex = wordPartIndex(attempt)
    if (partIndex === null || attempt.wordId === undefined) return []
    if (attempt.correctFirstTry) return []
    return [`word_${attempt.wordId}_${partIndex}`]
  }

  // 拼写题
  if (attempt.level === 3) {
    const block = spellErrorBlock(attempt)
    if (block === null) return []
    return [`${attempt.base}_spell_${block}`]
  }

  return []
}

/** 首答对时该 attempt "练到"的 key（用于推进 learned）：
 *  声调题/词题精确定位；拼写题按 base 推进该 base 名下所有 active 的 spell key。 */
function firstTryTargets(attempt: Attempt): { keys: string[]; spellBase: string | null } {
  if (attempt.level === 1) {
    if (attempt.chosenTone === 0) return { keys: [], spellBase: null }
    return { keys: [`${attempt.base}_tone_${attempt.tone}`], spellBase: null }
  }
  if (attempt.level === 2) {
    const partIndex = wordPartIndex(attempt)
    if (partIndex === null || attempt.wordId === undefined) return { keys: [], spellBase: null }
    return { keys: [`word_${attempt.wordId}_${partIndex}`], spellBase: null }
  }
  if (attempt.level === 3) {
    return { keys: [], spellBase: attempt.base }
  }
  return { keys: [], spellBase: null }
}

function isSpellKey(key: string): boolean {
  return key.includes('_spell_')
}

function baseOfSpellKey(key: string): string {
  const idx = key.indexOf('_spell_')
  return key.slice(0, idx)
}

function dedupeAscending(sessions: number[]): number[] {
  const seen = new Set<number>()
  const out: number[] = []
  for (const s of sessions) {
    if (seen.has(s)) continue
    seen.add(s)
    out.push(s)
  }
  return out.sort((a, b) => a - b).slice(-LEARN_STREAK)
}

/** 一局结算：登记新错项 + 推进首答对的错项到 learned。不可变，返回新 MasteryState。 */
export function registerRoundSettlements(
  attempts: Attempt[],
  mastery: MasteryState,
  sessionKey: number
): MasteryState {
  const errorKeys = new Set<string>()
  const firstTryKeys = new Set<string>()
  const firstTrySpellBases = new Set<string>()

  for (const attempt of attempts) {
    if (attempt.npcUsed || attempt.timedOut || attempt.attemptsUsed === undefined) continue

    if (attempt.attemptsUsed >= 2) {
      for (const key of errorKeysForAttempt(attempt)) errorKeys.add(key)
    } else if (attempt.attemptsUsed === 1) {
      const target = firstTryTargets(attempt)
      for (const key of target.keys) firstTryKeys.add(key)
      if (target.spellBase) firstTrySpellBases.add(target.spellBase)
    }
  }

  // 1. 拷贝现有 entry
  const next: MasteryState = {}
  for (const [key, entry] of Object.entries(mastery)) {
    next[key] = { ...entry, firstTrySessions: [...entry.firstTrySessions] }
  }

  // 2. 答错的 key → active + 重置
  for (const key of errorKeys) {
    next[key] = { state: 'active', firstTrySessions: [], lastErrorSession: sessionKey }
  }

  // 3. 首答对的 key → 推进 firstTrySessions，满 3 转 learned
  for (const [key, entry] of Object.entries(next)) {
    if (entry.state !== 'active') continue
    if (errorKeys.has(key)) continue // 本局有错的不推进
    const promoted =
      firstTryKeys.has(key) ||
      (isSpellKey(key) && firstTrySpellBases.has(baseOfSpellKey(key)))
    if (!promoted) continue
    entry.firstTrySessions = dedupeAscending([...entry.firstTrySessions, sessionKey])
    if (entry.firstTrySessions.length >= LEARN_STREAK) {
      entry.state = 'learned'
    }
  }

  // 4. 软上限裁剪（超出按 lastErrorSession 最老淘汰）
  trimMastery(next)
  return next
}

function trimMastery(state: MasteryState): void {
  const active = Object.entries(state)
    .filter(([, e]) => e.state === 'active')
    .sort(([, a], [, b]) => a.lastErrorSession - b.lastErrorSession)
  const learned = Object.entries(state)
    .filter(([, e]) => e.state === 'learned')
    .sort(([, a], [, b]) => a.lastErrorSession - b.lastErrorSession)

  for (const [key] of active.slice(0, Math.max(0, active.length - MAX_ACTIVE))) {
    delete state[key]
  }
  for (const [key] of learned.slice(0, Math.max(0, learned.length - MAX_LEARNED))) {
    delete state[key]
  }
}

export function activeMasteryCount(mastery: MasteryState): number {
  return Object.values(mastery).filter((e) => e.state === 'active').length
}

export function activeMasteryKeys(mastery: MasteryState): string[] {
  return Object.entries(mastery)
    .filter(([, e]) => e.state === 'active')
    .map(([key]) => key)
}

export type { MasteryEntry }
