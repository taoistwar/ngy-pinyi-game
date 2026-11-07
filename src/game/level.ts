export type HatStyle = 'none' | 'cap' | 'deerstalker' | 'crown'

export type DetectiveLevel = {
  level: number
  label: string
  minBadges: number
  hat: HatStyle
  desc: string
}

export const LEVELS: DetectiveLevel[] = [
  { level: 1, label: '见习侦探', minBadges: 0, hat: 'none', desc: '完成第一次侦查' },
  { level: 2, label: '正式侦探', minBadges: 1, hat: 'cap', desc: '获得第一枚徽章' },
  { level: 3, label: '资深侦探', minBadges: 7, hat: 'deerstalker', desc: '集齐七枚徽章' },
  { level: 4, label: '金牌侦探', minBadges: 14, hat: 'crown', desc: '集齐全部徽章' }
]

export function levelFor(badgeCount: number): DetectiveLevel {
  const count = Number.isFinite(badgeCount) ? Math.max(0, Math.floor(badgeCount)) : 0
  let current = LEVELS[0]
  for (const item of LEVELS) {
    if (count >= item.minBadges) current = item
  }
  return current
}

export function nextLevel(current: DetectiveLevel): DetectiveLevel | null {
  const index = LEVELS.indexOf(current)
  return index >= 0 ? LEVELS[index + 1] ?? null : null
}
