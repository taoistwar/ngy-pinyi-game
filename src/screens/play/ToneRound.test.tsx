// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BY_BASE } from '../../data/syllables'
import type { RoundConfig, ToneQuestion } from '../../game/adaptive'
import { emptyProgress, type Progress } from '../../game/progress'
import { comboReply, localHint } from '../../game/npc'
import { playSuccess, playSyllable, playToneContour, playFanfare } from '../../game/audio'
import { reportQuestion } from '../../game/issue'
import { drawTone, installPointerEvent } from '../../test/trace'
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

vi.mock('../../game/issue', () => ({
  reportQuestion: vi.fn().mockResolvedValue({
    ok: true,
    number: 12,
    url: 'https://github.com/o/r/issues/12'
  })
}))

installPointerEvent()

const CONFIG = { mode: 1 as const, count: 1, filter: 'all' as const }
const PROGRESS: Progress = emptyProgress()

function question(): ToneQuestion {
  const group = BY_BASE.get('ma')
  if (!group) throw new Error('missing ma')
  return { kind: 'tone', target: group[1], options: group }
}

function renderRound(overrides: Partial<RoundConfig> = {}, questions?: ToneQuestion[]) {
  const onExit = vi.fn()
  const onFinish = vi.fn()
  const view = render(
    <ToneRound
      config={{ ...CONFIG, ...overrides }}
      questions={questions ?? [question()]}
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

    drawTone(container, 2)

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
      correctFirstTry: true,
      attemptsUsed: 1,
      npcUsed: false,
      timedOut: false
    })
  })

  it('wipes the ink when the next question comes up', async () => {
    const user = userEvent.setup()
    const group = BY_BASE.get('ma')
    if (!group) throw new Error('missing ma')
    const second: ToneQuestion = { kind: 'tone', target: group[0], options: group }
    const { container } = renderRound({}, [question(), second])

    drawTone(container, 2)
    expect(container.querySelector('.trace-line')).not.toBeNull()

    await user.click(await screen.findByRole('button', { name: '下一题' }))

    expect(container.querySelector('.trace-line')).toBeNull()
    expect(container.querySelector('.trace-verdict')).toBeNull()
  })

  it('records the drawn tone as the first choice and reveals after three misses', () => {
    const { container, onFinish } = renderRound()

    drawTone(container, 1)

    expect(screen.queryByText('正确答案')).toBeNull()
    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ errorType: 'tone', hintLevel: 1, tone: 2 })
    )
    expect(screen.getByRole('button', { name: '听调型提示' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '听调型提示' }))
    expect(playToneContour).toHaveBeenCalledWith(2)

    drawTone(container, 3)
    drawTone(container, 4)

    expect(screen.getByText('正确答案')).toBeTruthy()
    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ hintLevel: 3, tone: 2 })
    )

    fireEvent.click(screen.getByRole('button', { name: '查看侦查结果' }))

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
      hintUsed: true,
      attemptsUsed: 4,
      npcUsed: false,
      timedOut: false
    })
  })

  it('awards half points when the hint was used before a correct answer', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(screen.getByRole('button', { name: '让调调提示' }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: true, points: 5 })
    expect(summary.score).toBe(5)
  })

  it('awards half points when the answer is found after a miss', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    drawTone(container, 1)
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, points: 5 })
    expect(summary.score).toBe(5)
    // 第 2 次才答对：attemptsUsed=2；没点提示按钮，答错自动触发 NPC 不算 npcUsed
    expect(summary.attempts[0]).toMatchObject({
      attemptsUsed: 2,
      correctFirstTry: false,
      npcUsed: false,
      timedOut: false
    })
  })

  it('marks npcUsed=true when the child taps the hint button', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    // 主动点提示按钮，再答对
    await user.click(screen.getByRole('button', { name: /调调提示|提示/ }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.attempts[0]).toMatchObject({
      attemptsUsed: 1,
      correctFirstTry: true,
      npcUsed: true
    })
  })

  it('lets the child draw again after a miss', () => {
    const { container } = renderRound()

    drawTone(container, 1)

    expect(container.querySelector('.tone-trace.is-wrong')).toBeTruthy()
    expect(screen.queryByText('正确答案')).toBeNull()

    drawTone(container, 2)

    expect(container.querySelector('.tone-trace.is-correct')).toBeTruthy()
  })

  it('ignores a tap that never became a stroke', () => {
    const { container } = renderRound()
    const board = container.querySelector<HTMLElement>('.tone-trace')
    if (!board) throw new Error('missing trace board')

    fireEvent.pointerDown(board, { clientX: 140, clientY: 300, pointerId: 1 })
    fireEvent.pointerUp(board, { clientX: 140, clientY: 300, pointerId: 1 })

    expect(screen.getByText(/太短啦/)).toBeTruthy()
    expect(screen.queryByText('正确答案')).toBeNull()
  })

  it('stops counting first-try success after the ten second window', () => {
    vi.useFakeTimers()
    const { container, onFinish } = renderRound({ difficulty: 'normal' })

    expect(container.querySelector('.trace-guide')).toBeNull()
    expect(screen.getByText('10 秒作答 · 可重听 2 次')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '播放声音' }))
    expect(screen.getByText(/还剩 10 秒/)).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(screen.getByText(/时间到/)).toBeTruthy()

    drawTone(container, 2)
    fireEvent.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, timedOut: true, points: 5 })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({
      correctFirstTry: false,
      hintUsed: true,
      attemptsUsed: 1,
      npcUsed: false,
      timedOut: true
    })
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
      drawTone(container, 2)
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }
    expect(screen.getByText('连对 2 题')).toBeTruthy()

    drawTone(container, 2)

    expect(comboReply).toHaveBeenCalledWith(3)
  })

  it('fires a fanfare celebration on the fifth consecutive first-try answer', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(5)

    for (let i = 0; i < 5; i += 1) {
      drawTone(container, 2)
      expect(playFanfare).toHaveBeenCalledTimes(i === 4 ? 1 : 0)
      if (i < 4) await user.click(screen.getByRole('button', { name: '下一题' }))
    }

    expect(screen.getByText('连对 5 题！')).toBeTruthy()
  })

  it('breaks the combo after a missed question', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(3)

    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '下一题' }))

    drawTone(container, 1)
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '下一题' }))

    drawTone(container, 2)

    expect(comboReply).not.toHaveBeenCalled()
    expect(screen.queryByText(/连对/)).toBeNull()
  })

  it('shows all four reference curves and keeps listening unlimited in easy mode', () => {
    const { container } = renderRound({ difficulty: 'easy' })

    expect(container.querySelectorAll('.trace-guide')).toHaveLength(4)
    const play = screen.getByRole('button', { name: '播放声音' })

    for (let i = 0; i < 5; i += 1) fireEvent.click(play)

    expect(play).toHaveProperty('disabled', false)
    expect(screen.queryByText(/还剩/)).toBeNull()
    expect(playSyllable).toHaveBeenCalledWith(
      expect.objectContaining({ base: 'ma', tone: 2 }),
      0.9
    )
  })

  it('reveals the reference curves once the question is settled', () => {
    const { container } = renderRound({ difficulty: 'normal' })

    drawTone(container, 2)

    expect(container.querySelectorAll('.trace-guide')).toHaveLength(4)
  })

  it('collects case clue cards in the header as first-try answers pile up', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(10, { caseId: 'case1' })

    expect(container.querySelectorAll('.clue-dot')).toHaveLength(4)
    expect(container.querySelectorAll('.clue-dot.is-found')).toHaveLength(0)

    for (let i = 0; i < 2; i += 1) {
      drawTone(container, 2)
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }

    drawTone(container, 2)

    expect(container.querySelectorAll('.clue-dot.is-found')).toHaveLength(1)
    expect(screen.getByText('线索 1 / 4')).toBeTruthy()
    expect(container.querySelectorAll('.clue-dot.is-new')).toHaveLength(1)
  })

  it('collects clue cards for the daily mystery story as well', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(5, { daily: true, storyId: 'case2' })

    expect(container.querySelectorAll('.clue-dot')).toHaveLength(4)

    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '下一题' }))
    drawTone(container, 2)

    expect(container.querySelectorAll('.clue-dot.is-found')).toHaveLength(1)
    expect(screen.getByText('线索 1 / 4')).toBeTruthy()
  })

  it('hides the clue track outside of a case', () => {
    const { container } = renderQuestions(2)

    expect(container.querySelectorAll('.clue-dot')).toHaveLength(0)
    expect(screen.queryByText(/线索/)).toBeNull()
  })

  it('keeps the running score in the hud as the round goes', () => {
    const { container } = renderRound()

    expect(container.querySelector('.score-chip')?.textContent).toContain('0')

    drawTone(container, 2)

    expect(container.querySelector('.score-chip')?.textContent).toContain('10')
  })

  it('shows one stage node per question and advances the marker as the round goes', async () => {
    const user = userEvent.setup()
    const { container } = renderQuestions(3)

    expect(container.querySelectorAll('.stage-node')).toHaveLength(3)
    expect(container.querySelectorAll('.stage-node.is-done')).toHaveLength(0)
    expect(container.querySelectorAll('.stage-node.is-current')).toHaveLength(1)

    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '下一题' }))

    expect(container.querySelectorAll('.stage-node.is-done')).toHaveLength(1)
    expect(container.querySelectorAll('.stage-node.is-current')).toHaveLength(1)
  })

  it('lets the child hear the sound again after answering, even when replays are used up', () => {
    const { container } = renderRound({ difficulty: 'normal' })
    const play = screen.getByRole('button', { name: '播放声音' })

    fireEvent.click(play)
    fireEvent.click(play)
    fireEvent.click(play)
    expect(play).toHaveProperty('disabled', true)

    drawTone(container, 2)

    expect(play).toHaveProperty('disabled', false)
    fireEvent.click(play)
    expect(playSyllable).toHaveBeenCalledTimes(4)
  })

  it('reports the current question and its audio to the issue tracker', async () => {
    const user = userEvent.setup()
    renderRound({ difficulty: 'hard', caseId: 'case1' })

    await user.click(screen.getByRole('button', { name: '报告声音有问题' }))

    expect(reportQuestion).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 1,
        questionId: 'm_a_2',
        label: 'má',
        base: 'ma',
        initial: 'm',
        final: 'a',
        tone: 2,
        difficulty: 'hard',
        caseId: 'case1'
      })
    )
    expect(await screen.findByText('已报错')).toBeTruthy()
  })

  it('lets the child retry when the report could not be sent', async () => {
    const user = userEvent.setup()
    vi.mocked(reportQuestion).mockResolvedValueOnce({ ok: false, error: 'network' })
    renderRound()

    await user.click(screen.getByRole('button', { name: '报告声音有问题' }))

    expect(await screen.findByText('报错失败')).toBeTruthy()
    expect(screen.getByRole('button', { name: '报告声音有问题' })).toHaveProperty('disabled', false)
  })
})
