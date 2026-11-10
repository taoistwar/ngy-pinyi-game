// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { lastPlaybackInfo } from './audio'
import { buildReportPayload, reportQuestion } from './issue'

vi.mock('./audio', () => ({
  lastPlaybackInfo: vi.fn()
}))

const DRAFT = {
  mode: 1 as const,
  questionId: 'm_a_2',
  label: 'má',
  base: 'ma',
  initial: 'm',
  final: 'a',
  tone: 2,
  difficulty: 'normal' as const,
  caseId: 'case1'
}

function stubFetch(response: Partial<Response> | Error) {
  const mock = vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response)))
  vi.stubGlobal('fetch', mock)
  return mock
}

function jsonResponse(body: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => body } as unknown as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

describe('buildReportPayload', () => {
  it('keeps the question fields and the environment needed to reproduce it', () => {
    vi.mocked(lastPlaybackInfo).mockReturnValue({
      file: 'm_a_2.mp3',
      source: 'file',
      rate: 1,
      at: 1_700_000_000_000
    })

    const payload = buildReportPayload(DRAFT)

    expect(payload).toMatchObject({
      reason: 'audio',
      mode: 1,
      questionId: 'm_a_2',
      label: 'má',
      base: 'ma',
      initial: 'm',
      final: 'a',
      tone: 2,
      difficulty: 'normal',
      caseId: 'case1',
      audioFile: 'm_a_2.mp3',
      audioSource: 'file',
      rate: 1
    })
    expect(payload.clientAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(payload.url).toContain('http')
    expect(typeof payload.userAgent).toBe('string')
  })

  it('omits the audio fields when nothing has been played yet', () => {
    vi.mocked(lastPlaybackInfo).mockReturnValue(null)

    const payload = buildReportPayload(DRAFT)

    expect(payload).not.toHaveProperty('audioFile')
    expect(payload).not.toHaveProperty('audioSource')
  })

  it('drops empty optional fields', () => {
    const payload = buildReportPayload({ ...DRAFT, base: '', storyId: '', detail: '   ' })

    expect(payload).not.toHaveProperty('base')
    expect(payload).not.toHaveProperty('storyId')
    expect(payload).not.toHaveProperty('detail')
  })
})

describe('reportQuestion', () => {
  it('posts to the report endpoint and returns the issue receipt', async () => {
    vi.mocked(lastPlaybackInfo).mockReturnValue(null)
    const fetchMock = stubFetch(
      jsonResponse({ ok: true, issue: { number: 7, url: 'https://github.com/o/r/issues/7' } }, true, 201)
    )

    const result = await reportQuestion(DRAFT)

    expect(result).toEqual({ ok: true, number: 7, url: 'https://github.com/o/r/issues/7' })

    const [url, options] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/report')
    expect(options.method).toBe('POST')
    expect((options.headers as Record<string, string>)['Content-Type']).toBe('application/json')

    const body = JSON.parse(String(options.body))
    expect(body).toMatchObject({ reason: 'audio', mode: 1, questionId: 'm_a_2', label: 'má' })
  })

  it('passes the server error code back to the caller', async () => {
    vi.mocked(lastPlaybackInfo).mockReturnValue(null)
    stubFetch(jsonResponse({ error: 'report_not_configured' }, false, 503))

    const result = await reportQuestion(DRAFT)

    expect(result).toEqual({ ok: false, error: 'report_not_configured' })
  })

  it('falls back to a network error when the request throws', async () => {
    vi.mocked(lastPlaybackInfo).mockReturnValue(null)
    stubFetch(new Error('offline'))

    const result = await reportQuestion(DRAFT)

    expect(result).toEqual({ ok: false, error: 'network' })
  })
})
