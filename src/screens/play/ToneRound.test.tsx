// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BY_BASE } from '../../data/syllables'
import type { RoundConfig, ToneQuestion } from '../../game/adaptive'
import type { Progress } from '../../game/progress'
import { comboReply, localHint } from '../../game/npc'
import { playSuccess, playSyllable, playToneContour, playFanfare } from '../../game/audio'
import { ToneRound } from './ToneRound'

vi.mock('../../game/audio', () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playToneContour: vi.fn(),
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playFanfare: vi.fn(),
  speakNpc: vi.fn()
}))

vi.mock('../../game/npc', () => ({
  localHint: vi.fn((context: { hintLevel: number }) => ({
    emotion: 'think',
    line: `提示 ${context.hintLevel}`,
    hintLevel: context.hintLevel,
    highlight: 'replay_button'
  })),
  askNpc: vi.fn(() => new Promise(() => {})),
  cheerReply: vi.fn(() => ({
    emotion: 'cheer',
    line: '好耳朵',
    hintLevel: 0,
    highlight: 'none'
  })),
  comboReply: vi.fn((combo: number) => ({
    emotion: 'cheer',
    line: `连对 ${combo} 题`,
    hintLevel: 0,
    highlight: 'none'
  }))
}))

const CONFIG = { mode: 1 as const, count: 1, filter: 'all' as const }
const PROGRESS: Progress = {
  attempts: [],
  badges: [],
  dailyCount: 0,
  lastDaily: null,
  caseStars: {},
  score: 0
}

function question(): ToneQuestion {
  const group = BY_BASE.get('ma')
  if (!group) throw new Error('missing ma')
  return { kind: 'tone', target: group[1], options: group }
}

function renderRound(overrides: Partial<RoundConfig> = {}) {
  const onExit = vi.fn()
  const onFinish = vi.fn()
  const view = render(
    <ToneRound
      config={{ ...CONFIG, ...overrides }}
      questions={[question()]}
      onExit={onExit}
      onFinish={onFinish}
    />
  )
  return { ...view, onExit, onFinish }
}

function renderQuestions(count: number, overrides: Partial<RoundConfig> = {}) {
  const questions = Array.from({ length: count }, () => question())
  const onFinish = vi.fn()
  const view = render(
    <ToneRound
      config={{ ...CONFIG, ...overrides }}
      questions={questions}
      onExit={vi.fn()}
      onFinish={onFinish}
    />
  )
  return { ...view, onFinish }
}

function toneCards(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>('.tone-card'))
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ToneRound', () => {
  it('finishes a correct answer with a first-try result', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(toneCards(container)[1])

    expect(screen.getByText('正确答案')).toBeTruthy()
    expect(playSuccess).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(onFinish).toHaveBeenCalledTimes(1)
    const summary = onFinish.mock.calls[0][0]
    expect(summary.results).toHaveLength(1)
    expect(summary.results[0]).toMatchObject({ expected: '二声', correct: true, points: 10 })
    expect(summary.score).toBe(10)
    expect(summary.attempts).toHaveLength(1)
    expect(summary.attempts[0]).toMatchObject({
      level: 1,
      base: 'ma',
      tone: 2,
      correctFirstTry: true
    })
  })

  it('records a wrong first choice and reveals after three misses', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(toneCards(container)[0])

    expect(screen.queryByText('正确答案')).toBeNull()
    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ errorType: 'tone', hintLevel: 1, tone: 2 })
    )
    expect(screen.getByRole('button', { name: '听调型提示' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '听调型提示' }))
    expect(playToneContour).toHaveBeenCalledWith(2)

    await user.click(toneCards(container)[2])
    await user.click(toneCards(container)[3])

    expect(screen.getByText('正确答案')).toBeTruthy()
    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ hintLevel: 3, tone: 2 })
    )

    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({
      expected: '二声',
      chosen: '一声',
      correct: false,
      points: 0
    })
    expect(summary.score).toBe(0)
    expect(summary.attempts[0]).toMatchObject({
      tone: 2,
      chosenTone: 1,
      correctFirstTry: false,
      hintUsed: true
    })
  })

  it('awards half points when the hint was used before a correct answer', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(screen.getByRole('button', { name: '让调调提示' }))
    await user.click(toneCards(container)[1])
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: true, points: 5 })
    expect(summary.score).toBe(5)
  })

  it('awards half points when the answer is found after a miss', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(toneCards(container)[0])
    await user.click(toneCards(container)[1])
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, points: 5 })
    expect(summary.score).toBe(5)
  })

  it('disables wrong options once they are chosen', async () => {
    const user = userEvent.setup()
    const { container } = renderRound()

    await user.click(toneCards(container)[0])

    expect(toneCards(container)[0].disabled).toBe(true)
    expect(toneCards(container)[2].disabled).toBe(false)
  })

  it('stops counting first-try success after the ten second window', () => {
    vi.useFakeTimers()
    const { container, onFinish } = renderRound({ difficulty: 'normal' })

    expect(container.querySelector('.tone-curve')).toBeNull()
    expect(screen.getByText('10 秒作答 · 可重听 2 次')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '播放声音' }))
    expect(screen.getByText(/还剩 10 秒/)).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(screen.getByText(/时间到/)).toBeTruthy()

    fireEvent.click(toneCards(container)[1])
    fireEvent.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, timedOut: true, points: 5 })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({ correctFirstTry: false, hintUsed: true })
  })

  it('allows exactly two replays in normal mode', () => {
    renderRound({ difficulty: 'normal' })
    const play = screen.getByRole('button', { name: '播放声音' })

    fireEvent.click(play)
    fireEvent.click(play)
    expect(play).toHaveProperty('disabled', false)

    fireEvent.click(play)
    expect(play).toHaveProperty('disabled', true)
    expect(screen.getByText(/重听次数已用完/)).toBeTruthy()
  })

  it('cheers when the third consecutive first-try answer lands', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(3)

    for (let i = 0; i < 2; i += 1) {
      await user.click(toneCards(container)[1])
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }
    expect(screen.getByText('连对 2 题')).toBeTruthy()

    await user.click(toneCards(container)[1])

    expect(comboReply).toHaveBeenCalledWith(3)
  })

  it('fires a fanfare celebration on the fifth consecutive first-try answer', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(5)

    for (let i = 0; i < 5; i += 1) {
      await user.click(toneCards(container)[1])
      expect(playFanfare).toHaveBeenCalledTimes(i === 4 ? 1 : 0)
      if (i < 4) await user.click(screen.getByRole('button', { name: '下一题' }))
    }

    expect(screen.getByText('连对 5 题！')).toBeTruthy()
  })

  it('breaks the combo after a missed question', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(3)

    await user.click(toneCards(container)[1])
    await user.click(screen.getByRole('button', { name: '下一题' }))

    await user.click(toneCards(container)[0])
    await user.click(toneCards(container)[1])
    await user.click(screen.getByRole('button', { name: '下一题' }))

    await user.click(toneCards(container)[1])

    expect(comboReply).not.toHaveBeenCalled()
    expect(screen.queryByText(/连对/)).toBeNull()
  })

  it('shows curves and keeps listening unlimited in easy mode', () => {
    const { container } = renderRound({ difficulty: 'easy' })

    expect(container.querySelectorAll('.tone-card .tone-curve')).toHaveLength(4)
    const play = screen.getByRole('button', { name: '播放声音' })

    for (let i = 0; i < 5; i += 1) fireEvent.click(play)

    expect(play).toHaveProperty('disabled', false)
    expect(screen.queryByText(/还剩/)).toBeNull()
    expect(playSyllable).toHaveBeenCalledWith(
      expect.objectContaining({ base: 'ma', tone: 2 }),
      0.9
    )
  })

  it('collects case clue cards in the header as first-try answers pile up', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(10, { caseId: 'case1' })

    expect(container.querySelectorAll('.clue-dot')).toHaveLength(4)
    expect(container.querySelectorAll('.clue-dot.is-found')).toHaveLength(0)

    for (let i = 0; i < 2; i += 1) {
      await user.click(toneCards(container)[1])
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }

    await user.click(toneCards(container)[1])

    expect(container.querySelectorAll('.clue-dot.is-found')).toHaveLength(1)
    expect(screen.getByText('线索 1 / 4')).toBeTruthy()
    expect(container.querySelectorAll('.clue-dot.is-new')).toHaveLength(1)
  })

  it('hides the clue track outside of a case', async () => {
    const { container } = renderQuestions(2)

    expect(container.querySelectorAll('.clue-dot')).toHaveLength(0)
    expect(screen.queryByText(/线索/)).toBeNull()
  })
})
