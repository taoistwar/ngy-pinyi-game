import { afterEach, describe, expect, it, vi } from 'vitest'

async function loadHandler(env = {}) {
  vi.resetModules()
  vi.unstubAllEnvs()
  vi.stubEnv('MODELSCOPE_API_KEY', '')
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  const module = await import('./npc.js')
  return module.createNpcHandler()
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

function modelResponse(payload, ok = true, status = 200) {
  const content = typeof payload === 'string' ? payload : JSON.stringify(payload)
  return {
    ok,
    status,
    json: async () => ({ choices: [{ message: { content } }] })
  }
}

const CONTEXT = { questionId: 'ma_1', errorType: 'tone', hintLevel: 1, tone: 2 }
const REPLY = {
  emotion: 'think',
  line: '先听开头，再判断声音的走向。',
  hintLevel: 1,
  highlight: 'replay_button'
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('context validation', () => {
  it.each([
    ['missing body', undefined],
    ['empty object', {}],
    ['empty question id', { ...CONTEXT, questionId: '' }],
    ['question id too long', { ...CONTEXT, questionId: 'a'.repeat(81) }],
    ['unknown error type', { ...CONTEXT, errorType: 'tone2' }],
    ['hint level too high', { ...CONTEXT, hintLevel: 4 }],
    ['hint level not integer', { ...CONTEXT, hintLevel: 1.5 }],
    ['tone out of range', { ...CONTEXT, tone: 5 }],
    ['tone as string', { ...CONTEXT, tone: '2' }]
  ])('rejects %s', async (_label, body) => {
    const handler = await loadHandler()
    const res = createRes()

    await handler({ body }, res)

    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: 'invalid_context' })
  })

  it('accepts a valid context', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(modelResponse(REPLY)))
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(200)
  })

  it.each([
    ['tone', { ...CONTEXT, errorType: 'tone' }],
    ['initial', { ...CONTEXT, errorType: 'initial' }],
    ['medial', { ...CONTEXT, errorType: 'medial' }],
    ['final', { ...CONTEXT, errorType: 'final' }],
    ['whole', { ...CONTEXT, errorType: 'whole' }]
  ])('accepts the %s error type in the whitelist', async (_label, body) => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(modelResponse(REPLY)))
    const res = createRes()

    await handler({ body }, res)

    expect(res.statusCode).toBe(200)
  })
})

describe('configuration', () => {
  it('returns 503 without an api key', async () => {
    const handler = await loadHandler()
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(503)
    expect(res.body).toEqual({ error: 'npc_not_configured' })
  })

  it('reports configured state', async () => {
    vi.resetModules()
    vi.stubEnv('MODELSCOPE_API_KEY', 'test-key')
    const module = await import('./npc.js')

    expect(module.npcConfigured()).toBe(true)
  })
})

describe('model request and response', () => {
  it('sends only structured context and returns a normalized reply', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    const fetchMock = vi.fn().mockResolvedValue(
      modelResponse({
        emotion: 'think',
        line: '  先听   开头，再判断声音的走向。 ',
        hintLevel: 1,
        highlight: 'replay_button'
      })
    )
    vi.stubGlobal('fetch', fetchMock)
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(200)
    expect(res.body).toEqual({ ...REPLY, line: '先听 开头，再判断声音的走向。' })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toContain('/chat/completions')
    expect(options.headers.Authorization).toBe('Bearer test-key')

    const body = JSON.parse(options.body)
    expect(body.messages[1].content).toContain('错误类型：tone')
    expect(body.messages[1].content).toContain('提示层级：1')
    expect(body.messages[1].content).toContain('目标声调：二声')
    expect(body.messages[0].content).toContain('只有当 hintLevel 为 3 时才可以公布声调')
    expect(JSON.stringify(res.body)).not.toContain('test-key')
  })

  it('clamps an out-of-range hint level from the model', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(modelResponse({ ...REPLY, hintLevel: 9 }))
    )
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(200)
    expect(res.body.hintLevel).toBe(3)
  })

  it('reuses cached hints for the same error, tone and level', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    const fetchMock = vi.fn().mockResolvedValue(modelResponse(REPLY))
    vi.stubGlobal('fetch', fetchMock)

    const first = createRes()
    const second = createRes()
    await handler({ body: CONTEXT }, first)
    await handler({ body: { ...CONTEXT, questionId: 'other_9' } }, second)

    expect(first.body).toEqual(REPLY)
    expect(second.body).toEqual(REPLY)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('failure handling', () => {
  it.each([
    ['non-json text', '抱歉，我不能回答。'],
    ['missing fields', { emotion: 'think' }],
    ['unknown emotion', { ...REPLY, emotion: 'angry' }],
    ['unknown highlight', { ...REPLY, highlight: 'sparkle' }],
    ['line too short', { ...REPLY, line: '好' }],
    ['line too long', { ...REPLY, line: '啊'.repeat(61) }]
  ])('returns 503 for %s', async (_label, payload) => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(modelResponse(payload)))
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(503)
    expect(res.body).toEqual({ error: 'npc_unavailable' })
  })

  it('returns 503 when the upstream rejects the request', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(modelResponse('', false, 500)))
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(503)
    expect(res.body).toEqual({ error: 'npc_unavailable' })
  })

  it('returns 503 when the network throws', async () => {
    const handler = await loadHandler({ MODELSCOPE_API_KEY: 'test-key' })
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const res = createRes()

    await handler({ body: CONTEXT }, res)

    expect(res.statusCode).toBe(503)
    expect(res.body).toEqual({ error: 'npc_unavailable' })
  })
})
