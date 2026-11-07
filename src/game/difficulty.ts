export type Difficulty = 'easy' | 'normal' | 'hard'

export type DifficultyRules = {
  speechRate: number
  answerSeconds: number | null
  maxPlays: number | null
  showToneCurve: boolean
}

export const DIFFICULTIES: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'easy', label: '轻松', desc: '0.9x · 显示调型 · 不限时' },
  { id: 'normal', label: '普通', desc: '1.0x · 10 秒 · 重听 2 次' },
  { id: 'hard', label: '困难', desc: '1.1x · 10 秒 · 重听 2 次' }
]

const RULES: Record<Difficulty, DifficultyRules> = {
  easy: { speechRate: 0.9, answerSeconds: null, maxPlays: null, showToneCurve: true },
  normal: { speechRate: 1, answerSeconds: 10, maxPlays: 3, showToneCurve: false },
  hard: { speechRate: 1.1, answerSeconds: 10, maxPlays: 3, showToneCurve: false }
}

export function difficultyOf(value: Difficulty | undefined): Difficulty {
  return value === 'easy' || value === 'hard' ? value : 'normal'
}

export function rulesFor(value: Difficulty | undefined): DifficultyRules {
  return RULES[difficultyOf(value)]
}
