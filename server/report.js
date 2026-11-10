const TOKEN = process.env.GITHUB_TOKEN ?? ''
const REPO = process.env.GITHUB_REPO ?? ''
const API_BASE = (process.env.GITHUB_API_BASE ?? 'https://api.github.com').replace(/\/$/, '')
const TIMEOUT_MS = Math.min(Math.max(Number(process.env.REPORT_TIMEOUT_MS) || 6000, 1000), 15000)
const LABELS = (process.env.GITHUB_ISSUE_LABELS ?? '')
  .split(',')
  .map((label) => label.trim())
  .filter(Boolean)

const TONE_NAMES = { 0: '轻声', 1: '一声', 2: '二声', 3: '三声', 4: '四声' }
const MODE_NAMES = { 1: '单音节辨调', 2: '词语辨调', 3: '听音拼写' }
const SOURCE_NAMES = { file: '录音文件', speech: '浏览器语音合成', tone: '调型提示音' }
const DIFFICULTY_NAMES = { easy: '轻松', normal: '普通', hard: '困难' }

const REASONS = new Set(['audio'])
const AUDIO_SOURCES = new Set(['file', 'speech', 'tone'])
const DIFFICULTIES = new Set(['easy', 'normal', 'hard'])

function cappedText(value, max) {
  if (typeof value !== 'string') return undefined
  const text = value.trim()
  return text ? text.slice(0, max) : undefined
}

// 只保留白名单字段，避免把儿童输入或任意数据带进 issue。
export function normalizeReport(body) {
  if (!body || typeof body !== 'object') return null

  const { reason, mode } = body
  if (!REASONS.has(reason)) return null
  if (!Number.isInteger(mode) || mode < 1 || mode > 3) return null

  const questionId = typeof body.questionId === 'string' ? body.questionId.trim() : ''
  if (questionId.length < 1 || questionId.length > 120) return null

  const label = cappedText(body.label, 80)
  if (!label) return null

  const report = { reason, mode, questionId, label }

  for (const [key, max] of [
    ['base', 20],
    ['initial', 20],
    ['final', 20],
    ['detail', 200],
    ['caseId', 40],
    ['storyId', 40],
    ['audioFile', 120],
    ['audioText', 40],
    ['clientAt', 40],
    ['url', 300],
    ['userAgent', 300],
    ['build', 200]
  ]) {
    const value = cappedText(body[key], max)
    if (value) report[key] = value
  }

  if (body.tone !== undefined) {
    if (!Number.isInteger(body.tone) || body.tone < 0 || body.tone > 4) return null
    report.tone = body.tone
  }

  if (body.rate !== undefined) {
    if (typeof body.rate !== 'number' || !Number.isFinite(body.rate) || body.rate < 0.5 || body.rate > 2) {
      return null
    }
    report.rate = body.rate
  }

  if (body.difficulty !== undefined) {
    if (!DIFFICULTIES.has(body.difficulty)) return null
    report.difficulty = body.difficulty
  }

  if (body.audioSource !== undefined) {
    if (!AUDIO_SOURCES.has(body.audioSource)) return null
    report.audioSource = body.audioSource
  }

  return report
}

export function reportConfigured() {
  return Boolean(TOKEN && REPO)
}

function issueTitle(report) {
  const tone = TONE_NAMES[report.tone]
  const suffix = tone ? ` · ${tone}` : ''
  return `[声音报错] ${report.label}（${report.questionId}）${suffix}`
}

function issueBody(report) {
  const syllable = [report.initial && `声母 ${report.initial}`, report.final && `韵母 ${report.final}`]
    .filter(Boolean)
    .join(' / ')

  const rows = [
    ['题型', MODE_NAMES[report.mode]],
    ['题目标识', `\`${report.questionId}\``],
    ['拼音 / 词语', report.label],
    ['音节', syllable || report.base],
    ['目标声调', TONE_NAMES[report.tone]],
    ['难度', DIFFICULTY_NAMES[report.difficulty]],
    ['案件 / 悬案', report.caseId ?? report.storyId],
    ['补充说明', report.detail],
    ['音频来源', SOURCE_NAMES[report.audioSource]],
    ['音频文件', report.audioFile && `\`${report.audioFile}\``],
    ['播放语速', report.rate],
    ['提交时间', report.clientAt],
    ['页面', report.url],
    ['构建版本', report.build],
    ['浏览器', report.userAgent]
  ].filter(([, value]) => value !== undefined && value !== null && value !== '')

  const table = rows.map(([key, value]) => `| ${key} | ${value} |`).join('\n')
  const audioHint = report.audioFile
    ? `\`public/audio/${report.audioFile}\``
    : report.audioSource === 'speech'
      ? '浏览器语音合成（该音节没有录音）'
      : report.audioSource === 'tone'
        ? 'Web Audio 调型提示音（没有录音也没有可用汉字）'
        : '未记录到播放（提交前可能没有点播放）'

  return `## 孩子觉得这道题的播放声音不对

请人工复听，核对这道题的声调是否被读错；确认后在原题上修复。

| 项目 | 值 |
| --- | --- |
${table}

### 复现步骤

1. 打开上面的页面（本地可用 \`npm run dev\` + \`npm run server\`）。
2. 做到题目标识为 \`${report.questionId}\` 的这道题（${MODE_NAMES[report.mode]}）。
3. 点「播放声音」，对照 ${audioHint} 与目标声调「${TONE_NAMES[report.tone] ?? '未提供'}」确认听感。
4. 如果确认读错，按原文件名替换录音，或修正 \`src/data/audio-plan.ts\` 的选字后重跑 \`npm run audio:plan && npm run audio:gen\`。

### 原始信息

\`\`\`json
${JSON.stringify(report, null, 2)}
\`\`\`

> 由《声调侦探》答题页的「报错」按钮自动提交，只含题目与音频信息，不含儿童姓名、声音或账号。
`
}

async function createIssue(report) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(`${API_BASE}/repos/${REPO}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'tone-detective-report'
      },
      body: JSON.stringify({
        title: issueTitle(report),
        body: issueBody(report),
        ...(LABELS.length ? { labels: LABELS } : {})
      }),
      signal: controller.signal
    })

    if (!response.ok) throw new Error(`github api ${response.status}`)

    const data = await response.json()
    return {
      number: typeof data?.number === 'number' ? data.number : null,
      url: typeof data?.html_url === 'string' ? data.html_url : null
    }
  } finally {
    clearTimeout(timer)
  }
}

export function createReportHandler() {
  return async (req, res) => {
    const report = normalizeReport(req.body)
    if (!report) {
      res.status(400).json({ error: 'invalid_report' })
      return
    }

    if (!reportConfigured()) {
      res.status(503).json({ error: 'report_not_configured' })
      return
    }

    try {
      const issue = await createIssue(report)
      console.info('[report] issue created:', issue.url ?? issue.number ?? 'unknown')
      res.status(201).json({ ok: true, issue })
    } catch (error) {
      console.warn('[report] failed:', error instanceof Error ? error.message : 'unknown error')
      res.status(502).json({ error: 'report_failed' })
    }
  }
}
