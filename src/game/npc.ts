import { TONE_DESCRIPTIONS, TONE_NAMES } from './tone'

export type NpcMood = 'idle' | 'listen' | 'think' | 'cheer' | 'encourage' | 'point'
export type NpcHighlight = 'none' | 'tone_curve' | 'replay_button' | 'confusion_pair'

export type NpcReply = {
  emotion: NpcMood
  line: string
  hintLevel: number
  highlight: NpcHighlight
}

export type NpcErrorType = 'tone' | 'initial' | 'medial' | 'final' | 'whole'

export type NpcContext = {
  questionId: string
  errorType: NpcErrorType
  hintLevel: number
  tone: number
}

const CHEERS = [
  '好耳朵！这个声音被你抓住了。',
  '漂亮，侦探帽上又多了一颗星。',
  '就是它！你听得很准。',
  '厉害，这个调型骗不过你。'
]

const ENCOURAGES = [
  '别急，再听一次，注意声音的尾巴。',
  '差一点点，我们先听开头。',
  '没关系，侦探也要多听几遍。'
]

export function cheerReply(): NpcReply {
  return {
    emotion: 'cheer',
    line: CHEERS[Math.floor(Math.random() * CHEERS.length)],
    hintLevel: 0,
    highlight: 'none'
  }
}

export function comboReply(combo: number): NpcReply {
  return {
    emotion: 'cheer',
    line: `连对 ${combo} 题！侦探帽要发光了。`,
    hintLevel: 0,
    highlight: 'none'
  }
}

export function encourageReply(): NpcReply {
  return {
    emotion: 'encourage',
    line: ENCOURAGES[Math.floor(Math.random() * ENCOURAGES.length)],
    hintLevel: 1,
    highlight: 'replay_button'
  }
}

export function localHint(context: NpcContext): NpcReply {
  const { hintLevel, tone, errorType } = context

  if (hintLevel >= 3) {
    return {
      emotion: 'point',
      line: `答案是${TONE_NAMES[tone]}，${TONE_DESCRIPTIONS[tone]}`,
      hintLevel: 3,
      highlight: 'tone_curve'
    }
  }

  if (errorType === 'initial') {
    return {
      emotion: 'think',
      line: hintLevel >= 2 ? '先听第一个音，再把声母卡片放进去。' : '仔细听开头，是哪个声母？',
      hintLevel,
      highlight: 'replay_button'
    }
  }

  if (errorType === 'medial') {
    return {
      emotion: 'think',
      line: hintLevel >= 2 ? '听中间那段滑动音，是哪一撇？' : '注意声音中间的滑音部分。',
      hintLevel,
      highlight: 'replay_button'
    }
  }

  if (errorType === 'final') {
    return {
      emotion: 'think',
      line: hintLevel >= 2 ? '听结尾，嘴巴最后停在什么形状？' : '注意声音的结尾部分。',
      hintLevel,
      highlight: 'replay_button'
    }
  }

  if (errorType === 'whole') {
    return {
      emotion: 'think',
      line: '这是整体认读音节，找一个完整的卡片就好。',
      hintLevel,
      highlight: 'replay_button'
    }
  }

  if (hintLevel >= 2) {
    return {
      emotion: 'encourage',
      line: '放慢速度再听一次，注意声音是往上走还是往下走。',
      hintLevel,
      highlight: 'tone_curve'
    }
  }

  return {
    emotion: 'think',
    line: '先听开头，再判断声音是平、上扬、先降后升，还是一路下降。',
    hintLevel,
    highlight: 'replay_button'
  }
}

function normalize(data: unknown): NpcReply | null {
  if (!data || typeof data !== 'object') return null
  const value = data as Record<string, unknown>
  const emotions: NpcMood[] = ['idle', 'listen', 'think', 'cheer', 'encourage', 'point']
  const highlights: NpcHighlight[] = ['none', 'tone_curve', 'replay_button', 'confusion_pair']

  if (typeof value.line !== 'string' || value.line.length === 0 || value.line.length > 60) {
    return null
  }
  if (!emotions.includes(value.emotion as NpcMood)) return null
  if (!highlights.includes(value.highlight as NpcHighlight)) return null

  return {
    emotion: value.emotion as NpcMood,
    line: value.line,
    hintLevel: Math.min(Math.max(Number(value.hintLevel) || 0, 0), 3),
    highlight: value.highlight as NpcHighlight
  }
}

export async function askNpc(context: NpcContext): Promise<NpcReply> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 2500)

  try {
    const response = await fetch('/api/npc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(context),
      signal: controller.signal
    })
    if (!response.ok) throw new Error(`npc ${response.status}`)
    const data: unknown = await response.json()
    return normalize(data) ?? localHint(context)
  } catch {
    return localHint(context)
  } finally {
    window.clearTimeout(timer)
  }
}
