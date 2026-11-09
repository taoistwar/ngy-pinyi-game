import { CASE_STORIES, type CaseStory } from './case-stories'
import { CASE_BY_ID, CASES, type CaseDef, type CaseId } from './cases'

/** 今日悬案按案件顺序轮换，每天一场，9 天一循环。 */
export const DAILY_CASES: CaseId[] = CASES.map((item) => item.id)

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 24 * 60 * 60 * 1000

function dayNumber(dateKey: string): number | null {
  const match = DATE_PATTERN.exec(dateKey)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS)
}

/**
 * 按本地日期字符串（`todayKey()` 的 `YYYY-MM-DD`）挑选当天悬案。
 * 只依赖日期本身，不依赖时钟或随机数，因此同一天多次调用结果一致。
 */
export function dailyCaseId(dateKey: string): CaseId {
  const day = dayNumber(dateKey)
  if (day === null) return DAILY_CASES[0]
  const index = ((day % DAILY_CASES.length) + DAILY_CASES.length) % DAILY_CASES.length
  return DAILY_CASES[index]
}

export type DailyCase = {
  id: CaseId
  def: CaseDef
  story: CaseStory
}

export function dailyCase(dateKey: string): DailyCase {
  const id = dailyCaseId(dateKey)
  const def = CASE_BY_ID.get(id)
  if (!def) throw new Error(`Unknown daily case: ${id}`)
  return { id, def, story: CASE_STORIES[id] }
}
