import type { Tone } from '../game/tone'
import { characterFor } from './words'

// 单字多音时语音合成会读成常用读音，改用同音单音字保证声调正确。
export const AUDIO_CHAR_OVERRIDES: Record<string, string> = {
  'pian:2': '骈',
  'ga:1': '旮',
  'juan:3': '捲',
  'fa:4': '珐',
  'zang:4': '葬',
  'zuan:1': '躜',
  'cen:1': '嵾',
  'ci:1': '疵',
  'cuan:2': '巑',
  'liao:3': '蓼',
  'piao:4': '票',
  'diao:4': '钓',
  'hang:2': '航',
  'jiao:4': '叫',
  'xing:4': '姓',
  'zhang:3': '掌',
  // 第二批：录音质检（F0 声调轨迹）发现合成器把这些多音字读成了别的声调，换成单音字重录。
  'gan:1': '柑',
  'hai:1': '咍',
  'jue:2': '决',
  'juan:4': '倦',
  'pie:3': '丿',
  'men:1': '椚',
  'quan:1': '悛',
  'sai:1': '腮',
  'sa:1': '仨',
  'wai:1': '竵',
  'wa:4': '腽',
  'yan:4': '雁',
  'zhuan:3': '竱',
  'zuan:4': '攥'
}

// 找不到单音字可用的声调：不生成录音，交给浏览器语音合成兜底，正式版需要人工补录。
export const AUDIO_SKIP = new Set(['dei:3', 'jue:3', 'li:1', 'ning:3'])

export function audioTextFor(base: string, tone: Tone): string | undefined {
  const key = `${base}:${tone}`
  if (AUDIO_SKIP.has(key)) return undefined
  return AUDIO_CHAR_OVERRIDES[key] ?? characterFor(base, tone)
}
