const API_BASE = (process.env.LLM_BASE_URL ?? 'https://api-inference.modelscope.cn/v1').replace(
  /\/$/,
  ''
)
const MODEL = process.env.LLM_MODEL ?? 'Qwen/Qwen2.5-7B-Instruct'
const API_KEY = process.env.MODELSCOPE_API_KEY ?? ''
const TIMEOUT_MS = Math.min(Math.max(Number(process.env.AI_TIMEOUT_MS) || 6000, 1000), 15000)
const CACHE_TTL = 10 * 60 * 1000

const TONE_NAMES = { 0: '轻声', 1: '一声', 2: '二声', 3: '三声', 4: '四声' }
const TONE_DESCRIPTIONS = {
  0: '轻声又短又轻，像悄悄话。',
  1: '一声平平的，像一条直线。',
  2: '二声往上扬，像小火箭起飞。',
  3: '三声先降后升，像小山谷。',
  4: '四声往下降，像滑滑梯。'
}

const ERROR_TYPES = new Set(['tone', 'initial', 'medial', 'final', 'whole'])
const EMOTIONS = new Set(['idle', 'listen', 'think', 'cheer', 'encourage', 'point'])
const HIGHLIGHTS = new Set(['none', 'tone_curve', 'replay_button', 'confusion_pair'])

const SYSTEM_PROMPT = `你是儿童拼音游戏《声调侦探》里的侦探助手“调调”。
你的任务是根据孩子当前的错误类型和提示层级，给出一句简短中文提示。

规则：
1. 只给提示，不直接说出完整答案；只有当 hintLevel 为 3 时才可以公布声调。
2. 不提问，不闲聊，不评价孩子，不提到分数、排名或 AI。
3. 语言适合 5-8 岁儿童，一句话不超过 45 个汉字。
4. 只输出一个 JSON 对象，不要输出 Markdown 或额外文字。

JSON 字段：
- emotion：idle、listen、think、cheer、encourage、point 之一
- line：中文提示
- hintLevel：0-3 的整数
- highlight：none、tone_curve、replay_button、confusion_pair 之一`

const cache = new Map()

export function npcConfigured() {
  return Boolean(API_KEY)
}

function validateContext(body) {
  if (!body || typeof body !== 'object') return null
  const { questionId, errorType, hintLevel, tone } = body

  if (typeof questionId !== 'string' || questionId.length < 1 || questionId.length > 80) {
    return null
  }
  if (!ERROR_TYPES.has(errorType)) return null
  if (!Number.isInteger(hintLevel) || hintLevel < 0 || hintLevel > 3) return null
  if (!Number.isInteger(tone) || tone < 0 || tone > 4) return null

  return { questionId: questionId.slice(0, 80), errorType, hintLevel, tone }
}

function extractJson(text) {
  if (typeof text !== 'string') return null
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

function normalize(value, hintLevel) {
  if (!value || typeof value !== 'object') return null
  if (typeof value.line !== 'string') return null

  const line = value.line.trim().replace(/\s+/g, ' ')
  if (line.length < 2 || line.length > 60) return null
  if (!EMOTIONS.has(value.emotion)) return null
  if (!HIGHLIGHTS.has(value.highlight)) return null

  const level = Number(value.hintLevel)
  return {
    emotion: value.emotion,
    line,
    hintLevel: Number.isFinite(level) ? Math.min(Math.max(Math.round(level), 0), 3) : hintLevel,
    highlight: value.highlight
  }
}

async function requestNpc(context) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  const userPrompt = [
    `错误类型：${context.errorType}`,
    `提示层级：${context.hintLevel}`,
    `目标声调：${TONE_NAMES[context.tone]}`,
    `调型说明：${TONE_DESCRIPTIONS[context.tone]}`
  ].join('\n')

  try {
    const response = await fetch(`${API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.6,
        max_tokens: 160
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      throw new Error(`model api ${response.status}`)
    }

    const data = await response.json()
    const text = data?.choices?.[0]?.message?.content
    const parsed = extractJson(text)
    const reply = normalize(parsed, context.hintLevel)
    if (!reply) throw new Error('invalid model reply')
    return reply
  } finally {
    clearTimeout(timer)
  }
}

export function createNpcHandler() {
  return async (req, res) => {
    const context = validateContext(req.body)
    if (!context) {
      res.status(400).json({ error: 'invalid_context' })
      return
    }

    if (!npcConfigured()) {
      res.status(503).json({ error: 'npc_not_configured' })
      return
    }

    const key = `${context.errorType}:${context.tone}:${context.hintLevel}`
    const cached = cache.get(key)
    if (cached && Date.now() - cached.at < CACHE_TTL) {
      res.json(cached.reply)
      return
    }

    try {
      const reply = await requestNpc(context)
      cache.set(key, { at: Date.now(), reply })
      if (cache.size > 200) {
        const oldest = cache.keys().next().value
        cache.delete(oldest)
      }
      res.json(reply)
    } catch (error) {
      console.warn('[npc] fallback:', error instanceof Error ? error.message : 'unknown error')
      res.status(503).json({ error: 'npc_unavailable' })
    }
  }
}
