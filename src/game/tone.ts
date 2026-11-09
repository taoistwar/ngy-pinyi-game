export type Tone = 0 | 1 | 2 | 3 | 4

const MARKS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ']
}

function toneTargetIndex(syllable: string): number {
  const a = syllable.indexOf('a')
  if (a >= 0) return a
  const o = syllable.indexOf('o')
  if (o >= 0) return o
  const e = syllable.indexOf('e')
  if (e >= 0) return e
  const iu = syllable.indexOf('iu')
  if (iu >= 0) return iu + 1
  const ui = syllable.indexOf('ui')
  if (ui >= 0) return ui + 1
  const v = syllable.indexOf('ü')
  if (v >= 0) return v
  const i = syllable.indexOf('i')
  if (i >= 0) return i
  const u = syllable.indexOf('u')
  if (u >= 0) return u
  return -1
}

export function markTone(base: string, tone: Tone): string {
  if (tone === 0) return base
  const index = toneTargetIndex(base)
  if (index < 0) return base
  const marks = MARKS[base[index]]
  if (!marks) return base
  return base.slice(0, index) + marks[tone - 1] + base.slice(index + 1)
}

export const TONE_NAMES: Record<number, string> = {
  0: '轻声',
  1: '一声',
  2: '二声',
  3: '三声',
  4: '四声'
}

export const TONE_DESCRIPTIONS: Record<number, string> = {
  0: '轻声又短又轻，像悄悄话。',
  1: '一声平平的，像一条直线。',
  2: '二声往上扬，像小火箭起飞。',
  3: '三声先降后升，像小山谷。',
  4: '四声往下降，像滑滑梯。'
}

export const TONE_SYMBOLS: Record<number, string> = {
  0: '·',
  1: 'ˉ',
  2: 'ˊ',
  3: 'ˇ',
  4: 'ˋ'
}

export const TONE_PATHS: Record<number, string> = {
  0: 'M 54 28 h 12',
  1: 'M 12 22 L 108 22',
  2: 'M 12 42 C 42 40, 78 24, 108 12',
  3: 'M 12 20 C 34 46, 62 50, 84 34 C 94 27, 102 22, 108 18',
  4: 'M 12 12 C 44 18, 82 34, 108 46'
}

export function toneClass(tone: number): string {
  return `tone-${tone}`
}
