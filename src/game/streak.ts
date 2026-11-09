const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 24 * 60 * 60 * 1000

function dayNumber(dateKey: string): number | null {
  const match = DATE_PATTERN.exec(dateKey)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const stamp = Date.UTC(year, month - 1, day)
  const check = new Date(stamp)
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null
  return Math.floor(stamp / DAY_MS)
}

export function dayGap(fromKey: string | null, toKey: string): number | null {
  if (!fromKey) return null
  const from = dayNumber(fromKey)
  const to = dayNumber(toKey)
  if (from === null || to === null) return null
  return to - from
}

export function nextStreak(previous: number, lastDaily: string | null, today: string): number {
  const gap = dayGap(lastDaily, today)
  if (gap === 0) return Math.max(previous, 1)
  if (gap === 1) return Math.max(previous, 0) + 1
  return 1
}

export function currentStreak(stored: number, lastDaily: string | null, today: string): number {
  const gap = dayGap(lastDaily, today)
  if (gap === null) return 0
  if (gap === 0 || gap === 1) return stored
  return 0
}

export function streakTitle(streak: number): string {
  if (streak <= 0) return '今天还没出勤，来破一桩悬案'
  return `连签 ${streak} 天`
}
