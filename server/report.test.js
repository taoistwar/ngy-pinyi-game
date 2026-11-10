import { afterEach, describe, expect, it, vi } from 'vitest'

async function loadReport(env = {}) {
  vi.resetModules()
  vi.unstubAllEnvs()
  vi.stubEnv('GITHUB_TOKEN', '')
  vi.stubEnv('GITHUB_REPO', '')
  vi.stubEnv('GITHUB_ISSUE_LABELS', '')
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  return import('./report.js')
}

function createRes() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    }
  }
}

function issueResponse(payload = { number: 12, html_url: 'https://github.com/o/r/issues/12' }, ok = true, status = 201) {
  return {
    ok,
    status,
    json: async () => payload
  }
}

const REPORT = {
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
  rate: 1,
  clientAt: '2026-11-10T08:00:00.000Z',
  url: 'https://example.com/',
  userAgent: 'Mozilla/5.0 (test)',
  build: './assets/index-abc123.js'
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('report validation', () => {
  it.each([
    ['missing body', undefined],
    ['empty object', {}],
    ['unknown reason', { ...REPORT, reason: 'chat' }],
    ['unknown mode', { ...REPORT, mode: 4 }],
    ['empty question id', { ...REPORT, questionId: '   ' }],
    ['question id too long', { ...REPORT, questionId: 'a'.repeat(121) }],
    ['empty label', { ...REPORT, label: '' }],
    ['tone out of range', { ...REPORT, tone: 5 }],
    ['tone not integer', { ...REPORT, tone: 1.5 }],
    ['unknown audio source', { ...REPORT, audioSource: 'youtube' }],
    ['rate out of range', { ...REPORT, rate: 9 }],
    ['unknown difficulty', { ...REPORT, difficulty: 'nightmare' }]
  ])('rejects %s', async (_label, body) => {
    const { createReportHandler } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    const res = createRes()

    await createReportHandler()({ body }, res)

    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: 'invalid_report' })
  })

  it('trims and caps the free-form fields instead of rejecting them', async () => {
    const { normalizeReport } = await loadReport()
    const report = normalizeReport({
      ...REPORT,
      label: `  ${'má'.repeat(80)}  `,
      detail: 'x'.repeat(400)
    })

    expect(report.label).toHaveLength(80)
    expect(report.detail).toHaveLength(200)
  })

  it('drops fields that are not on the whitelist', async () => {
    const { normalizeReport } = await loadReport()
    const report = normalizeReport({ ...REPORT, childName: '小明', freeText: '随便说点什么' })

    expect(report).not.toHaveProperty('childName')
    expect(report).not.toHaveProperty('freeText')
  })
})

describe('configuration', () => {
  it('reports unconfigured without a token and repo', async () => {
    const { reportConfigured } = await loadReport()
    expect(reportConfigured()).toBe(false)
  })

  it('reports configured with a token and repo', async () => {
    const { reportConfigured } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    expect(reportConfigured()).toBe(true)
  })

  it('returns 503 when the token or repo is missing', async () => {
    const { createReportHandler } = await loadReport()
    const res = createRes()

    await createReportHandler()({ body: REPORT }, res)

    expect(res.statusCode).toBe(503)
    expect(res.body).toEqual({ error: 'report_not_configured' })
  })
})

describe('github issue creation', () => {
  it('opens an issue with the question details and returns its number', async () => {
    const { createReportHandler } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    const fetchMock = vi.fn().mockResolvedValue(issueResponse())
    vi.stubGlobal('fetch', fetchMock)
    const res = createRes()

    await createReportHandler()({ body: REPORT }, res)

    expect(res.statusCode).toBe(201)
    expect(res.body).toEqual({
      ok: true,
      issue: { number: 12, url: 'https://github.com/o/r/issues/12' }
    })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.github.com/repos/o/r/issues')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer token')
    expect(options.headers.Accept).toContain('application/vnd.github')

    const body = JSON.parse(options.body)
    expect(body.title).toContain('声音报错')
    expect(body.title).toContain('má')
    expect(body.title).toContain('二声')
    expect(body.body).toContain('m_a_2')
    expect(body.body).toContain('m_a_2.mp3')
    expect(body.body).toContain('复现步骤')
    expect(body).not.toHaveProperty('labels')
    expect(JSON.stringify(body)).not.toContain('token')
  })

  it('says so when no playback was recorded before reporting', async () => {
    const { createReportHandler } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    const fetchMock = vi.fn().mockResolvedValue(issueResponse())
    vi.stubGlobal('fetch', fetchMock)
    const { audioFile, audioSource, rate, ...rest } = REPORT

    await createReportHandler()({ body: rest }, createRes())

    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.body).toContain('未记录到播放')
  })

  it('adds configured labels', async () => {
    const { createReportHandler } = await loadReport({
      GITHUB_TOKEN: 'token',
      GITHUB_REPO: 'o/r',
      GITHUB_ISSUE_LABELS: 'audio-report, pinyin'
    })
    const fetchMock = vi.fn().mockResolvedValue(issueResponse())
    vi.stubGlobal('fetch', fetchMock)

    await createReportHandler()({ body: REPORT }, createRes())

    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body.labels).toEqual(['audio-report', 'pinyin'])
  })

  it('returns 502 when github rejects the issue', async () => {
    const { createReportHandler } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(issueResponse({ message: 'nope' }, false, 422)))
    const res = createRes()

    await createReportHandler()({ body: REPORT }, res)

    expect(res.statusCode).toBe(502)
    expect(res.body).toEqual({ error: 'report_failed' })
  })

  it('returns 502 when the network throws', async () => {
    const { createReportHandler } = await loadReport({ GITHUB_TOKEN: 'token', GITHUB_REPO: 'o/r' })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const res = createRes()

    await createReportHandler()({ body: REPORT }, res)

    expect(res.statusCode).toBe(502)
    expect(res.body).toEqual({ error: 'report_failed' })
  })
})
