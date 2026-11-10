// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BY_BASE, type Syllable } from '../../data/syllables'
import type { RoundConfig, SpellQuestion } from '../../game/adaptive'
import { emptyProgress, type Progress } from '../../game/progress'
import { localHint, comboReply } from '../../game/npc'
import { playSuccess } from '../../game/audio'
import { reportQuestion } from '../../game/issue'
import { SpellRound } from './SpellRound'

vi.mock('../../game/audio', () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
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
    number: 33,
    url: 'https://github.com/o/r/issues/33'
  })
}))

const CONFIG = { mode: 3 as const, count: 1, filter: 'all' as const }
const PROGRESS: Progress = emptyProgress()

function syllable(base: string, tone: number): Syllable {
  const found = BY_BASE.get(base)?.find((item) => item.tone === tone)
  if (!found) throw new Error(`missing ${base}${tone}`)
  return found
}

function renderRound(question: SpellQuestion, overrides: Partial<RoundConfig> = {}, questionCount = 1) {
  const onExit = vi.fn()
  const onFinish = vi.fn()
  const view = render(
    <SpellRound
      config={{ ...CONFIG, ...overrides }}
      questions={Array.from({ length: questionCount }, () => question)}
      onExit={onExit}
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

describe('SpellRound', () => {
  it('builds a first-try correct syllable', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound({
      kind: 'spell',
      target: syllable('ma', 2),
      initialOptions: ['m', 'n', 'b', 'p'],
      finalOptions: ['a', 'o', 'e', 'i'],
      toneOptions: [1, 2, 3, 4]
    })

    const check = screen.getByRole('button', { name: '检查拼写' }) as HTMLButtonElement
    expect(check.disabled).toBe(true)

    await user.click(screen.getByRole('button', { name: 'm' }))
    await user.click(screen.getByRole('button', { name: 'a' }))
    await user.click(screen.getByRole('button', { name: '二声' }))

    expect(check.disabled).toBe(false)
    await user.click(check)

    expect(playSuccess).toHaveBeenCalledTimes(1)
    expect(screen.getByText('正确拼写')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({
      label: 'má',
      expected: 'má',
      chosen: 'má',
      correct: true,
      points: 10
    })
    expect(summary.score).toBe(10)
    expect(summary.attempts[0]).toMatchObject({
      level: 3,
      syllableId: 'm_a_2',
      chosenInitial: 'm',
      chosenFinal: 'a',
      chosenTone: 2,
      correctFirstTry: true
    })
  })

  it('reports the initial error but keeps the first attempt', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound({
      kind: 'spell',
      target: syllable('ma', 2),
      initialOptions: ['m', 'n', 'b', 'p'],
      finalOptions: ['a', 'o', 'e', 'i'],
      toneOptions: [1, 2, 3, 4]
    })

    await user.click(screen.getByRole('button', { name: 'n' }))
    await user.click(screen.getByRole('button', { name: 'a' }))
    await user.click(screen.getByRole('button', { name: '二声' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))

    expect(screen.queryByText('正确拼写')).toBeNull()
    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ errorType: 'initial', hintLevel: 1, tone: 2 })
    )

    await user.click(screen.getByRole('button', { name: 'm' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))

    expect(screen.getByText('正确拼写')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ chosen: 'ná', correct: false, points: 5 })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({
      chosenInitial: 'n',
      chosenTone: 2,
      correctFirstTry: false,
      hintUsed: true,
      attemptsUsed: 2,
      npcUsed: false
    })
  })

  it('awards half points when the hint was used before a correct answer', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound({
      kind: 'spell',
      target: syllable('ma', 2),
      initialOptions: ['m', 'n', 'b', 'p'],
      finalOptions: ['a', 'o', 'e', 'i'],
      toneOptions: [1, 2, 3, 4]
    })

    await user.click(screen.getByRole('button', { name: '提示' }))
    await user.click(screen.getByRole('button', { name: 'm' }))
    await user.click(screen.getByRole('button', { name: 'a' }))
    await user.click(screen.getByRole('button', { name: '二声' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: true, points: 5 })
    expect(summary.score).toBe(5)
  })

  it('uses a whole card and still requires the correct tone', async () => {
    const user = userEvent.setup()
    const { onFinish } = renderRound({
      kind: 'spell',
      target: syllable('yin', 3),
      wholeOptions: ['yin', 'ying', 'yun', 'yi'],
      toneOptions: [1, 2, 3, 4]
    })

    expect(screen.queryByText('声母')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'yin' }))
    await user.click(screen.getByRole('button', { name: '一声' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))

    expect(localHint).toHaveBeenLastCalledWith(
      expect.objectContaining({ errorType: 'tone', hintLevel: 1, tone: 3 })
    )

    await user.click(screen.getByRole('button', { name: '三声' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))

    expect(screen.getByText('正确拼写')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({
      expected: 'yǐn',
      chosen: 'yīn',
      correct: false,
      points: 5
    })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({
      syllableId: 'y_in_3',
      chosenTone: 1,
      correctFirstTry: false
    })
  })

  it('marks a late but correct spelling as not first-try', () => {
    vi.useFakeTimers()
    const { onFinish } = renderRound(
      {
        kind: 'spell',
        target: syllable('ma', 2),
        initialOptions: ['m', 'n', 'b', 'p'],
        finalOptions: ['a', 'o', 'e', 'i'],
        toneOptions: [1, 2, 3, 4]
      },
      { difficulty: 'normal' }
    )

    fireEvent.click(screen.getByRole('button', { name: '播放声音' }))
    act(() => {
      vi.advanceTimersByTime(10_000)
    })

    fireEvent.click(screen.getByRole('button', { name: 'm' }))
    fireEvent.click(screen.getByRole('button', { name: 'a' }))
    fireEvent.click(screen.getByRole('button', { name: '二声' }))
    fireEvent.click(screen.getByRole('button', { name: '检查拼写' }))
    fireEvent.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const summary = onFinish.mock.calls[0][0]
    expect(summary.results[0]).toMatchObject({ correct: false, timedOut: true, points: 5 })
    expect(summary.score).toBe(5)
    expect(summary.attempts[0]).toMatchObject({ correctFirstTry: false, hintUsed: true })
  })

  it('shows the combo and cheers on the third consecutive first-try answer', async () => {
    const user = userEvent.setup()
    renderRound(
      {
        kind: 'spell',
        target: syllable('ma', 2),
        initialOptions: ['m', 'n', 'b', 'p'],
        finalOptions: ['a', 'o', 'e', 'i'],
        toneOptions: [1, 2, 3, 4]
      },
      {},
      3
    )

    for (let i = 0; i < 2; i += 1) {
      await user.click(screen.getByRole('button', { name: 'm' }))
      await user.click(screen.getByRole('button', { name: 'a' }))
      await user.click(screen.getByRole('button', { name: '二声' }))
      await user.click(screen.getByRole('button', { name: '检查拼写' }))
      await user.click(screen.getByRole('button', { name: '下一题' }))
    }
    expect(screen.getByText('连对 2 题')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'm' }))
    await user.click(screen.getByRole('button', { name: 'a' }))
    await user.click(screen.getByRole('button', { name: '二声' }))
    await user.click(screen.getByRole('button', { name: '检查拼写' }))

    expect(comboReply).toHaveBeenCalledWith(3)
  })

  it('reports the syllable audio to the issue tracker', async () => {
    const user = userEvent.setup()
    renderRound({
      kind: 'spell',
      target: syllable('ma', 2),
      initialOptions: ['m', 'n', 'b', 'p'],
      finalOptions: ['a', 'o', 'e', 'i'],
      toneOptions: [1, 2, 3, 4]
    })

    await user.click(screen.getByRole('button', { name: '报告声音有问题' }))

    expect(reportQuestion).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 3,
        questionId: 'm_a_2',
        label: 'má',
        base: 'ma',
        initial: 'm',
        final: 'a',
        tone: 2
      })
    )
    expect(await screen.findByText('已报错')).toBeTruthy()
  })
})
