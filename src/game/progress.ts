import { CASES, type CaseId } from './cases'
import type { Difficulty } from './difficulty'
import type { Tone } from './tone'

export type Attempt = {
  ts: number
  level: 1 | 2 | 3
  syllableId: string
  base: string
  initial: string
  final: string
  tone: Tone
  chosenTone: Tone
  chosenInitial?: string
  chosenFinal?: string
  wordId?: string
  difficulty?: Difficulty
  correctFirstTry: boolean
  hintUsed: boolean
}

export type Progress = {
  attempts: Attempt[]
  badges: string[]
  dailyCount: number
  lastDaily: string | null
  caseStars: Record<string, number>
  score: number
}

const STORAGE_KEY = 'tone-detective-v1'
const MAX_ATTEMPTS = 5000

export const ACHIEVEMENT_BADGES: Array<{ id: string; label: string; desc: string }> = [
  { id: 'first_case', label: '初出茅庐', desc: '完成第一次侦查' },
  { id: 'three_star', label: '神探之眼', desc: '任意一局获得三星' },
  { id: 'tone_10', label: '听音十连', desc: '累计首答正确 10 题' },
  { id: 'daily_3', label: '每日打卡', desc: '完成 3 次每日侦查' },
  { id: 'spell_10', label: '拼写高手', desc: '完成 10 道听音拼写' }
]

export function caseBadgeId(caseId: CaseId): string {
  return `${caseId}_clear`
}

export const CASE_BADGES: Array<{ id: string; label: string; desc: string }> = CASES.map(
  (item) => ({
    id: caseBadgeId(item.id),
    label: item.title,
    desc: `${item.code} 通关，获得至少 1 星`
  })
)

const CASE_BADGE_IDS = new Set(CASE_BADGES.map((badge) => badge.id))

export const BADGES = [...ACHIEVEMENT_BADGES, ...CASE_BADGES]

export function isCaseBadge(id: string): boolean {
  return CASE_BADGE_IDS.has(id)
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

function emptyProgress(): Progress {
  return { attempts: [], badges: [], dailyCount: 0, lastDaily: null, caseStars: {}, score: 0 }
}

function readCaseStars(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const stars: Record<string, number> = {}
  for (const [key, count] of Object.entries(value as Record<string, unknown>)) {
    if (typeof count === 'number' && Number.isInteger(count) && count >= 1 && count <= 3) {
      stars[key] = count
    }
  }
  return stars
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyProgress()
    const parsed = JSON.parse(raw) as Partial<Progress>
    const caseStars = readCaseStars(parsed.caseStars)
    const badges = new Set(Array.isArray(parsed.badges) ? parsed.badges : [])
    for (const [caseId, stars] of Object.entries(caseStars)) {
      const badge = caseBadgeId(caseId as CaseId)
      if (stars >= 1 && CASE_BADGE_IDS.has(badge)) badges.add(badge)
    }
    return {
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts.slice(-MAX_ATTEMPTS) : [],
      badges: Array.from(badges),
      dailyCount: typeof parsed.dailyCount === 'number' ? parsed.dailyCount : 0,
      lastDaily: typeof parsed.lastDaily === 'string' ? parsed.lastDaily : null,
      caseStars,
      score:
        typeof parsed.score === 'number' && Number.isFinite(parsed.score) && parsed.score >= 0
          ? parsed.score
          : 0
    }
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress: Progress): void {
  try {
    const trimmed: Progress = {
      ...progress,
      attempts: progress.attempts.slice(-MAX_ATTEMPTS)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // 隐私模式或存储已满时静默失败，游戏仍可继续
  }
}

export function appendAttempts(progress: Progress, attempts: Attempt[]): Progress {
  return { ...progress, attempts: [...progress.attempts, ...attempts].slice(-MAX_ATTEMPTS) }
}

export function addBadges(progress: Progress, ids: string[]): Progress {
  const next = new Set(progress.badges)
  for (const id of ids) next.add(id)
  return { ...progress, badges: Array.from(next) }
}

export function addScore(progress: Progress, points: number): Progress {
  if (!Number.isInteger(points) || points <= 0) return progress
  return { ...progress, score: progress.score + points }
}

export function markDailyDone(progress: Progress): Progress {
  return {
    ...progress,
    dailyCount: progress.dailyCount + 1,
    lastDaily: todayKey()
  }
}

export function recordCaseStars(progress: Progress, caseId: string, stars: number): Progress {
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) return progress
  const current = progress.caseStars[caseId] ?? 0
  if (stars <= current) return progress
  return {
    ...progress,
    caseStars: { ...progress.caseStars, [caseId]: stars }
  }
}

export function isDailyDone(progress: Progress): boolean {
  return progress.lastDaily === todayKey()
}

export function resetProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
