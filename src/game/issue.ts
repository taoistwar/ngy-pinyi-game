import { lastPlaybackInfo, type AudioSource } from './audio'

export type ReportDifficulty = 'easy' | 'normal' | 'hard'

export type ReportDraft = {
  mode: 1 | 2 | 3
  questionId: string
  label: string
  base?: string
  initial?: string
  final?: string
  tone?: number
  detail?: string
  difficulty?: ReportDifficulty
  caseId?: string
  storyId?: string
}

export type ReportPayload = {
  reason: 'audio'
  mode: 1 | 2 | 3
  questionId: string
  label: string
  base?: string
  initial?: string
  final?: string
  tone?: number
  detail?: string
  difficulty?: ReportDifficulty
  caseId?: string
  storyId?: string
  audioFile?: string
  audioSource?: AudioSource
  audioText?: string
  rate?: number
  clientAt: string
  url?: string
  userAgent?: string
  build?: string
}

export type ReportResult =
  | { ok: true; number: number | null; url: string | null }
  | { ok: false; error: string }

const REQUEST_TIMEOUT_MS = 8000

function capped(value: string | undefined, max: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text ? text.slice(0, max) : undefined
}

function buildScriptPath(): string | undefined {
  if (typeof document === 'undefined') return undefined
  const script = document.querySelector<HTMLScriptElement>('script[src*="/assets/"]')
  return script?.getAttribute('src') ?? undefined
}

// 拼出可复现的载荷：题目信息 + 孩子实际听到的音频来源 + 页面与构建信息。
export function buildReportPayload(draft: ReportDraft): ReportPayload {
  const payload: ReportPayload = {
    reason: 'audio',
    mode: draft.mode,
    questionId: capped(draft.questionId, 120) ?? '',
    label: capped(draft.label, 80) ?? '',
    clientAt: new Date().toISOString()
  }

  const optional: Array<[keyof ReportPayload, string | undefined, number]> = [
    ['base', draft.base, 20],
    ['initial', draft.initial, 20],
    ['final', draft.final, 20],
    ['detail', draft.detail, 200],
    ['caseId', draft.caseId, 40],
    ['storyId', draft.storyId, 40]
  ]

  for (const [key, value, max] of optional) {
    const text = capped(value, max)
    if (text) (payload as Record<string, unknown>)[key] = text
  }

  if (typeof draft.tone === 'number') payload.tone = draft.tone
  if (draft.difficulty) payload.difficulty = draft.difficulty

  const playback = lastPlaybackInfo()
  if (playback) {
    payload.audioFile = capped(playback.file, 120)
    payload.audioSource = playback.source
    payload.audioText = capped(playback.text, 40)
    payload.rate = playback.rate
  }

  const url = typeof location !== 'undefined' ? capped(location.href, 300) : undefined
  if (url) payload.url = url

  const userAgent = typeof navigator !== 'undefined' ? capped(navigator.userAgent, 300) : undefined
  if (userAgent) payload.userAgent = userAgent

  const build = capped(buildScriptPath(), 200)
  if (build) payload.build = build

  return payload
}

function readError(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const value = (data as { error?: unknown }).error
  return typeof value === 'string' ? value : null
}

function readIssue(data: unknown): { number: number | null; url: string | null } {
  if (!data || typeof data !== 'object') return { number: null, url: null }
  const issue = (data as { issue?: unknown }).issue
  if (!issue || typeof issue !== 'object') return { number: null, url: null }

  const value = issue as { number?: unknown; url?: unknown }
  return {
    number: typeof value.number === 'number' ? value.number : null,
    url: typeof value.url === 'string' ? value.url : null
  }
}

export async function reportQuestion(draft: ReportDraft): Promise<ReportResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildReportPayload(draft)),
      signal: controller.signal
    })

    if (!response.ok) {
      const data: unknown = await response.json().catch(() => null)
      return { ok: false, error: readError(data) ?? `http_${response.status}` }
    }

    const data: unknown = await response.json().catch(() => null)
    const issue = readIssue(data)
    return { ok: true, number: issue.number, url: issue.url }
  } catch {
    return { ok: false, error: 'network' }
  } finally {
    clearTimeout(timer)
  }
}
