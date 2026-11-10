// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { buildRound, type RoundConfig, type ToneQuestion } from '../../game/adaptive'
import { emptyProgress, type Progress } from '../../game/progress'
import { errorKeysForAttempt } from '../../game/mastery'
import type { RoundSummary } from '../../game/round'
import {
  MOLE_CARD_COUNT,
  MOLE_HIT_MS,
  MOLE_HOLES,
  MOLE_REST_MS,
  MOLE_TURNS,
  molePace,
  moleTurn
} from '../../game/mole'
import { playError, playSuccess, playSyllable } from '../../game/audio'
import { MoleRush } from './MoleRush'

vi.mock('../../game/audio', () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playToneContour: vi.fn(),
  playFanfare: vi.fn(),
  playChestOpen: vi.fn(),
  speakNpc: vi.fn(),
  unlockAudio: vi.fn()
}))

const config: RoundConfig = { mode: 1, count: MOLE_TURNS, filter: 'all', difficulty: 'normal' }

function turnsFor(roundConfig: RoundConfig, progress: Progress) {
  const questions = buildRound(roundConfig, progress) as ToneQuestion[]
  return questions.map((question, index) => moleTurn(question, index))
}

type Turns = ReturnType<typeof turnsFor>

function cards(container: HTMLElement, className: string) {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(`.mole-card.${className}`))
}

function cardFor(container: HTMLElement, turns: Turns, index: number, hit: boolean) {
  const target = turns[index].target.pinyin
  return cards(container, 'is-up').find((card) =>
    hit ? card.textContent === target : card.textContent !== target
  ) as HTMLButtonElement
}

function tick(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function hitTurn(container: HTMLElement, turns: Turns, index: number) {
  fireEvent.click(cardFor(container, turns, index, true))
  tick(MOLE_HIT_MS)
}

type RushProps = Parameters<typeof MoleRush>[0]

function renderRush(overrides: Partial<RushProps> = {}) {
  vi.useFakeTimers()
  const progress = overrides.progress ?? emptyProgress()
  const roundConfig = overrides.config ?? config
  const onFinish = vi.fn()
  const onExit = vi.fn()
  const onReplay = vi.fn()
  const utils = render(
    <MoleRush
      config={roundConfig}
      progress={progress}
      onExit={onExit}
      onFinish={onFinish}
      onReplay={onReplay}
    />
  )
  return { ...utils, onFinish, onExit, onReplay, turns: turnsFor(roundConfig, progress) }
}

function summaryOf(onFinish: ReturnType<typeof vi.fn>): RoundSummary {
  return onFinish.mock.calls[0][0] as RoundSummary
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  localStorage.clear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('MoleRush', () => {
  it('pops adaptive moles and plays the target at the tier speech rate', () => {
    const { container, turns } = renderRush()

    expect(screen.getByText('声调打地鼠')).toBeTruthy()
    expect(screen.queryByText(/试玩原型/)).toBeNull()
    expect(screen.getByText(/普通档/)).toBeTruthy()
    expect(container.querySelectorAll('.mole-hole')).toHaveLength(MOLE_HOLES)
    expect(cards(container, 'is-up')).toHaveLength(MOLE_CARD_COUNT)
    expect(cards(container, 'is-up').map((card) => card.textContent).sort()).toEqual(
      turns[0].cards.map((card) => card.pinyin).sort()
    )
    expect(playSyllable).toHaveBeenCalledTimes(1)
    expect(playSyllable).toHaveBeenCalledWith(turns[0].target.syllable, molePace('normal').speechRate)
  })

  it('shows a countdown bar that lasts exactly the tier window', () => {
    const { container } = renderRush()
    const bar = container.querySelector('.mole-timer .is-running') as HTMLElement
    expect(bar).toBeTruthy()
    expect(bar.style.animationDuration).toBe(`${molePace('normal').upMs}ms`)
  })

  it('freezes the hit for a beat before the next mole pops', () => {
    const { container, turns } = renderRush()

    fireEvent.click(cardFor(container, turns, 0, true))

    expect(cards(container, 'is-hit')).toHaveLength(1)
    expect(playSuccess).toHaveBeenCalledTimes(1)
    expect(screen.getByText('得分 5')).toBeTruthy()
    expect(screen.getByText('连对 1')).toBeTruthy()
    expect(screen.getByText('敲中 1')).toBeTruthy()
    expect(screen.getByText(/敲中了！\+5 分/)).toBeTruthy()
    expect(screen.getByText('第 1 / 8 只')).toBeTruthy()

    tick(MOLE_HIT_MS)

    expect(screen.getByText('第 2 / 8 只')).toBeTruthy()
    expect(cards(container, 'is-up')).toHaveLength(MOLE_CARD_COUNT)
    expect(playSyllable).toHaveBeenCalledTimes(2)
    expect(playSyllable).toHaveBeenLastCalledWith(
      turns[1].target.syllable,
      molePace('normal').speechRate
    )
  })

  it('marks a wrong mole as empty without penalty and keeps the target tappable', () => {
    const { container, turns } = renderRush()

    fireEvent.click(cardFor(container, turns, 0, false))

    expect(playError).toHaveBeenCalledTimes(1)
    expect(screen.getByText('得分 0')).toBeTruthy()
    expect(screen.getByText('连对 0')).toBeTruthy()
    expect(screen.getByText('敲中 0')).toBeTruthy()
    expect(screen.getByText('第 1 / 8 只')).toBeTruthy()
    expect(cards(container, 'is-miss')).toHaveLength(1)
    expect(screen.getByText(/再听一次/)).toBeTruthy()

    hitTurn(container, turns, 0)

    expect(screen.getByText('得分 5')).toBeTruthy()
    expect(screen.getByText('敲中 1')).toBeTruthy()
    expect(screen.getByText('第 2 / 8 只')).toBeTruthy()
  })

  it('lets an untouched mole escape, then serves the next one after a rest', () => {
    const { container, turns } = renderRush()

    tick(molePace('normal').upMs)

    expect(cards(container, 'is-up')).toHaveLength(0)
    expect(screen.getByText(/跑掉了/)).toBeTruthy()
    expect(screen.getByText('得分 0')).toBeTruthy()
    expect(screen.getByText('第 1 / 8 只')).toBeTruthy()

    tick(MOLE_REST_MS)

    expect(screen.getByText('第 2 / 8 只')).toBeTruthy()
    expect(cards(container, 'is-up').map((card) => card.textContent).sort()).toEqual(
      turns[1].cards.map((card) => card.pinyin).sort()
    )
    expect(playSyllable).toHaveBeenCalledTimes(2)
  })

  it('slows the window and the voice down on the easy tier', () => {
    const { container } = renderRush({ config: { ...config, difficulty: 'easy' } })
    const pace = molePace('easy')
    const bar = container.querySelector('.mole-timer .is-running') as HTMLElement

    expect(bar.style.animationDuration).toBe(`${pace.upMs}ms`)
    expect(playSyllable).toHaveBeenCalledWith(expect.anything(), pace.speechRate)

    tick(molePace('normal').upMs)
    expect(cards(container, 'is-up')).toHaveLength(MOLE_CARD_COUNT)

    tick(pace.upMs - molePace('normal').upMs)
    expect(cards(container, 'is-up')).toHaveLength(0)
    expect(screen.getByText(/跑掉了/)).toBeTruthy()
  })

  it('reports a clean run as a saved round without writing storage itself', () => {
    const { container, turns, onFinish } = renderRush()

    for (let index = 0; index < MOLE_TURNS; index += 1) {
      hitTurn(container, turns, index)
    }

    expect(screen.getByText('收工！')).toBeTruthy()
    expect(screen.getByText('金牌侦探')).toBeTruthy()
    expect(screen.getByText('得分 65')).toBeTruthy()
    expect(screen.getByText(/成绩已保存/)).toBeTruthy()
    expect(container.querySelectorAll('.mole-hole')).toHaveLength(0)
    expect(onFinish).toHaveBeenCalledTimes(1)

    const summary = summaryOf(onFinish)
    expect(summary.config).toBe(config)
    expect(summary.score).toBe(65)
    expect(summary.results).toHaveLength(MOLE_TURNS)
    expect(summary.results.every((result) => result.correct)).toBe(true)
    expect(summary.attempts).toHaveLength(MOLE_TURNS)
    expect(summary.attempts.map((attempt) => attempt.syllableId)).toEqual(
      turns.map((turn) => turn.target.syllable.id)
    )
    for (const attempt of summary.attempts) {
      expect(attempt.level).toBe(1)
      expect(attempt.correctFirstTry).toBe(true)
      expect(attempt.difficulty).toBe('normal')
      expect(attempt.attemptsUsed).toBe(1)
      expect(attempt.npcUsed).toBe(false)
      expect(attempt.timedOut).toBe(false)
    }
    expect(localStorage.getItem('tone-detective-v1')).toBeNull()
  })

  it('records a wrong first tap so the report can see the confusion', () => {
    const { container, turns, onFinish } = renderRush()

    for (let index = 0; index < 3; index += 1) {
      hitTurn(container, turns, index)
    }
    fireEvent.click(cardFor(container, turns, 3, false))
    hitTurn(container, turns, 3)
    for (let index = 4; index < MOLE_TURNS; index += 1) {
      hitTurn(container, turns, index)
    }

    const summary = summaryOf(onFinish)
    expect(summary.score).toBe(53)
    expect(summary.attempts[3].correctFirstTry).toBe(false)
    expect(summary.attempts[3].tone).toBe(turns[3].target.tone)
    expect(summary.attempts[3].chosenTone).not.toBe(turns[3].target.tone)
    expect(summary.attempts[3].attemptsUsed).toBe(2)
    expect(summary.results[3].correct).toBe(false)
    expect(screen.getByText('金牌侦探')).toBeTruthy()
  })

  it('counts both distractors as attempts and feeds the personal error pool', () => {
    const { container, turns, onFinish } = renderRush()

    fireEvent.click(cardFor(container, turns, 0, false))
    fireEvent.click(cardFor(container, turns, 0, false))
    expect(cards(container, 'is-miss')).toHaveLength(2)
    hitTurn(container, turns, 0)
    for (let index = 1; index < MOLE_TURNS; index += 1) {
      hitTurn(container, turns, index)
    }

    const attempt = summaryOf(onFinish).attempts[0]
    expect(attempt.attemptsUsed).toBe(3)
    expect(attempt.correctFirstTry).toBe(false)
    expect(attempt.npcUsed).toBe(false)
    expect(attempt.timedOut).toBe(false)
    expect(errorKeysForAttempt(attempt)).toEqual([
      `${turns[0].target.base}_tone_${turns[0].target.tone}`
    ])
  })

  it('reports a run where every mole escaped', () => {
    const { turns, onFinish } = renderRush()

    for (let index = 0; index < MOLE_TURNS; index += 1) {
      tick(molePace('normal').upMs)
      tick(MOLE_REST_MS)
    }

    expect(screen.getByText('见习侦探')).toBeTruthy()
    expect(screen.getByText('得分 0')).toBeTruthy()
    const summary = summaryOf(onFinish)
    expect(summary.score).toBe(0)
    expect(summary.results).toHaveLength(MOLE_TURNS)
    expect(summary.results.every((result) => result.timedOut && !result.correct)).toBe(true)
    expect(summary.attempts.every((attempt) => !attempt.correctFirstTry)).toBe(true)
    expect(
      summary.attempts.every(
        (attempt) => attempt.attemptsUsed === 4 && attempt.timedOut && !attempt.npcUsed
      )
    ).toBe(true)
    expect(summary.attempts.flatMap((attempt) => errorKeysForAttempt(attempt))).toEqual([])
    expect(summary.attempts.map((attempt) => attempt.chosenTone)).toEqual(
      turns.map((turn) => turn.target.tone)
    )
  })

  it('only asks before leaving once the round has records', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const first = renderRush()

    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    expect(confirm).not.toHaveBeenCalled()
    expect(first.onExit).toHaveBeenCalledTimes(1)

    cleanup()
    confirm.mockClear()
    const second = renderRush()
    hitTurn(second.container, second.turns, 0)

    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(second.onExit).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    fireEvent.click(screen.getByRole('button', { name: '返回' }))
    expect(second.onExit).toHaveBeenCalledTimes(1)
  })

  it('hands replay and home back to the app from the closing panel', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { container, turns, onFinish, onExit, onReplay } = renderRush()

    for (let index = 0; index < MOLE_TURNS; index += 1) {
      hitTurn(container, turns, index)
    }

    fireEvent.click(screen.getByRole('button', { name: '再来一局' }))
    expect(onReplay).toHaveBeenCalledTimes(1)
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(confirm).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: '返回首页' }))
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(confirm).not.toHaveBeenCalled()
  })
})
