import { describe, expect, it } from 'vitest'
import { BY_BASE } from '../data/syllables'
import {
  ADVENTURE_MAX_HP,
  adventureSummary,
  answerCheckpoint,
  createAdventureRun,
  type AdventureRun
} from './adventure'
import type { RoundConfig, ToneQuestion } from './adaptive'
import type { Attempt } from './progress'

const CONFIG: RoundConfig = { mode: 1, count: 3, filter: 'all' }

function toneQuestion(base: string, tone: 1 | 2 | 3 | 4): ToneQuestion {
  const group = BY_BASE.get(base)
  if (!group) throw new Error(`unknown base ${base}`)
  return {
    kind: 'tone',
    target: group.find((item) => item.tone === tone)!,
    options: group
  }
}

// 三道题：ma2 / ba4 / la1，错调选项按序 1,3,4 / 1,2,3 / 2,3,4
const QUESTIONS: ToneQuestion[] = [
  toneQuestion('ma', 2),
  toneQuestion('ba', 4),
  toneQuestion('la', 1)
]
const WRONG_OF: Array<Array<1 | 2 | 3 | 4>> = [
  [1, 3, 4],
  [1, 2, 3],
  [2, 3, 4]
]

function makeRun(maxHp = ADVENTURE_MAX_HP): AdventureRun {
  return createAdventureRun(QUESTIONS, CONFIG, maxHp)
}

describe('createAdventureRun', () => {
  it('初始处于 asking，HP 满，位于第 0 个检查点', () => {
    const run = makeRun()
    expect(run.phase).toBe('asking')
    expect(run.checkpoint).toBe(0)
    expect(run.hp).toBe(ADVENTURE_MAX_HP)
    expect(run.maxHp).toBe(ADVENTURE_MAX_HP)
    expect(run.total).toBe(3)
    expect(run.results).toHaveLength(0)
  })

  it('支持自定义 HP 上限', () => {
    const run = makeRun(5)
    expect(run.maxHp).toBe(5)
    expect(run.hp).toBe(5)
  })

  it('非法 HP 上限回退默认', () => {
    expect(makeRun(0).maxHp).toBe(ADVENTURE_MAX_HP)
  })
})

describe('answerCheckpoint', () => {
  it('非 asking 阶段原样返回同一引用', () => {
    const run = makeRun()
    let done = answerCheckpoint(run, QUESTIONS[0], 2)
    done = answerCheckpoint(done, QUESTIONS[1], 4)
    done = answerCheckpoint(done, QUESTIONS[2], 1)
    expect(done.phase).toBe('won')
    expect(answerCheckpoint(done, QUESTIONS[0], 3)).toBe(done)
  })

  it('首答正确记 10 分并推进到下一个检查点', () => {
    const run = makeRun()
    const answered = answerCheckpoint(run, QUESTIONS[0], 2)
    expect(answered.phase).toBe('asking')
    expect(answered.checkpoint).toBe(1)
    expect(answered.hp).toBe(ADVENTURE_MAX_HP)
    expect(answered.results[0]).toMatchObject({ correct: true, points: 10 })
    const attempt = answered.attempts[0] as Attempt
    expect(attempt.correctFirstTry).toBe(true)
    expect(attempt.level).toBe(1)
    expect(attempt.syllableId).toBe(QUESTIONS[0].target.id)
  })

  it('错过一次再答对：5 分、correct 为 false', () => {
    const run = makeRun()
    const missed = answerCheckpoint(run, QUESTIONS[0], 3)
    expect(missed.phase).toBe('asking')
    expect(missed.hp).toBe(ADVENTURE_MAX_HP - 1)
    const answered = answerCheckpoint(missed, QUESTIONS[0], 2)
    expect(answered.results[0]).toMatchObject({ correct: false, points: 5 })
    expect(answered.checkpoint).toBe(1)
  })

  it('在同一检查点错满 HP 后进入 lost，并记录 0 分结果', () => {
    const run = makeRun()
    let state = run
    for (const wrong of WRONG_OF[0]) {
      state = answerCheckpoint(state, QUESTIONS[0], wrong)
    }
    expect(state.phase).toBe('lost')
    expect(state.hp).toBe(0)
    expect(state.results).toHaveLength(1)
    expect(state.results[0].points).toBe(0)
    expect(state.results[0].correct).toBe(false)
  })

  it('连续答对全部检查点进入 won', () => {
    const run = makeRun()
    let state = answerCheckpoint(run, QUESTIONS[0], 2)
    state = answerCheckpoint(state, QUESTIONS[1], 4)
    state = answerCheckpoint(state, QUESTIONS[2], 1)
    expect(state.phase).toBe('won')
    expect(state.checkpoint).toBe(3)
    expect(state.results).toHaveLength(3)
  })
})

describe('adventureSummary', () => {
  it('汇总本局得分与结果、尝试记录', () => {
    const run = makeRun()
    let state = answerCheckpoint(run, QUESTIONS[0], 2)
    state = answerCheckpoint(state, QUESTIONS[1], 3)
    state = answerCheckpoint(state, QUESTIONS[1], 4)
    const summary = adventureSummary(state, CONFIG)
    expect(summary.score).toBe(15)
    expect(summary.results).toHaveLength(2)
    expect(summary.attempts).toHaveLength(2)
    expect(summary.config).toBe(CONFIG)
  })

  it('失败时只结算已完成检查点的内容', () => {
    const run = makeRun()
    let state = run
    for (const wrong of WRONG_OF[0]) {
      state = answerCheckpoint(state, QUESTIONS[0], wrong)
    }
    const summary = adventureSummary(state, CONFIG)
    expect(summary.score).toBe(0)
    expect(summary.results).toHaveLength(1)
    expect(summary.config.mode).toBe(1)
  })
})
