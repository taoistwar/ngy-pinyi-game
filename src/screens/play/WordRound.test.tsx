// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RoundConfig, WordQuestion } from '../../game/adaptive'
import { emptyProgress, type Progress } from '../../game/progress'
import { playSuccess, playWord } from '../../game/audio'
import { WORDS } from '../../data/words'
import { comboReply } from '../../game/npc'
import { reportQuestion } from '../../game/issue'
import { WordRound } from './WordRound'

vi.mock('../../game/audio', () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playWord: vi.fn().mockResolvedValue(undefined),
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
    number: 21,
    url: 'https://github.com/o/r/issues/21'
  })
}))

const CONFIG = { mode: 2 as const, count: 1, filter: 'all' as const }
const PROGRESS: Progress = emptyProgress()

function renderRound(overrides: Partial<RoundConfig> = {}, questionCount = 1) {
  const word = WORDS.find((item) => item.id === 'mama')
  if (!word) throw new Error('missing mama')
  const questions: WordQuestion[] = Array.from({ length: questionCount }, () => ({
    kind: 'word',
    word
  }))
  const onExit = vi.fn()
  const onFinish = vi.fn()
  const view = render(
    <WordRound
      config={{ ...CONFIG, ...overrides }}
      questions={questions}
      onExit={onExit}
      onFinish={onFinish}
    />
  )
  return { ...view, onFinish }
}

function toneButton(name: string, slot: number): HTMLElement {
  const buttons = screen.getAllByRole('button', { name })
  const button = buttons[slot]
  if (!button) throw new Error(`missing ${name} at slot ${slot}`)
  return button
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('WordRound', () => {
  it('accepts one tone per syllable including neutral tone', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound()

    await user.click(toneButton('一声', 0))
    await user.click(toneButton('轻声', 1))
    await user.click(screen.getByRole('button', { name: '确认声调' }))

    expect(playSuccess).toHaveBeenCalledTimes(1)
    expect(screen.getByText('mā ma')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results).toHaveLength(1)
    expect(summary.results[0]).toMatchObject({
      label: '妈妈',
      expected: 'mā ma',
      chosen: 'mā ma',
      correct: true,
      points: 10
    })
    expect(summary.score).toBe(10)
    expect(summary.attempts).toHaveLength(2)
    expect(summary.attempts[0]).toMatchObject({
      level: 2,
      syllableId: 'word_mama_0',
      base: 'ma',
      tone: 1,
      correctFirstTry: true
    })
    expect(summary.attempts[1]).toMatchObject({
      syllableId: 'word_mama_1',
      tone: 0,
      chosenTone: 0,
      correctFirstTry: true
    })
  })

  it('marks the wrong syllable and keeps the first attempt', async () => {
    const user = userEvent.setup()
    const { container, onFinish } = renderRound()

    await user.click(toneButton('二声', 0))
    await user.click(toneButton('轻声', 1))
    await user.click(screen.getByRole('button', { name: '确认声调' }))

    expect(container.querySelectorAll('.syllable-block.is-wrong')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: '提示' })).toBeNull()

    await user.click(toneButton('一声', 0))
    await user.click(screen.getByRole('button', { name: '确认声调' }))

    expect(screen.getByText('mā ma')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({
      expected: 'mā ma',
      chosen: 'má ma',
      correct: false,
      points: 5
    })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({ chosenTone: 2, correctFirstTry: false })
    expect(summary.attempts[1]).toMatchObject({ chosenTone: 0, correctFirstTry: true })
    expect(summary.attempts[0].hintUsed).toBe(true)
    // 词级第 2 次确认才全对：attemptsUsed=2 写到每个 part；没点提示按钮
    expect(summary.attempts[0]).toMatchObject({ attemptsUsed: 2, npcUsed: false })
    expect(summary.attempts[1]).toMatchObject({ attemptsUsed: 2 })
  })

  it('awards half points when the hint was used before a correct answer', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound()

    await user.click(screen.getByRole('button', { name: '提示' }))
    await user.click(toneButton('一声', 0))
    await user.click(toneButton('轻声', 1))
    await user.click(screen.getByRole('button', { name: '确认声调' }))
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: true, points: 5 })
    expect(summary.score).toBe(5)
  })

  it('plays the whole word', async () => {
    const user = userEvent.setup()
    renderRound()

    await user.click(screen.getByRole('button', { name: '播放词语' }))

    expect(playWord).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'mama', word: '妈妈' }),
      1
    )
  })

  it('marks a word answered after the window as not first-try', () => {
    vi.useFakeTimers()
    const { onFinish } = renderRound({ difficulty: 'normal' })

    fireEvent.click(screen.getByRole('button', { name: '播放词语' }))
    act(() => {
      vi.advanceTimersByTime(10_000)
    })

    fireEvent.click(toneButton('一声', 0))
    fireEvent.click(toneButton('轻声', 1))
    fireEvent.click(screen.getByRole('button', { name: '确认声调' }))
    fireEvent.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, timedOut: true, points: 5 })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({ correctFirstTry: false, hintUsed: true })
  })

  it('shows the combo and cheers on the third consecutive first-try answer', async () => {
    const user = userEvent.setup()
    renderRound({}, 3)

    for (let i = 0; i < 2; i += 1) {
      await user.click(toneButton('一声', 0))
      await user.click(toneButton('轻声', 1))
      await user.click(screen.getByRole('button', { name: '确认声调' }))
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }
    expect(screen.getByText('连对 2 题')).toBeTruthy()

    await user.click(toneButton('一声', 0))
    await user.click(toneButton('轻声', 1))
    await user.click(screen.getByRole('button', { name: '确认声调' }))

    expect(comboReply).toHaveBeenCalledWith(3)
  })

  it('reports the word audio to the issue tracker', async () => {
    const user = userEvent.setup()
    renderRound({ caseId: 'case2' })

    await user.click(screen.getByRole('button', { name: '报告声音有问题' }))

    expect(reportQuestion).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 2,
        questionId: 'word_mama',
        label: '妈妈',
        caseId: 'case2'
      })
    )
    expect(await screen.findByText('已报错')).toBeTruthy()
  })
})
