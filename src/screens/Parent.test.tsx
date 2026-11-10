// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { emptyProgress, type Progress } from '../game/progress'
import { Parent } from './Parent'

const EMPTY: Progress = emptyProgress()

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0)
})

afterEach(() => {
  vi.restoreAllMocks()
  cleanup()
})

async function unlock(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('算术题答案'), '36')
  await user.click(screen.getByRole('button', { name: '进入报告' }))
}

describe('Parent', () => {
  it('requires the correct answer before showing the report', async () => {
    const user = userEvent.setup()
    render(<Parent progress={EMPTY} onBack={vi.fn()} onReset={vi.fn()} />)

    expect(screen.getByText('6 × 6 = ?')).toBeTruthy()
    await user.type(screen.getByLabelText('算术题答案'), '35')
    await user.click(screen.getByRole('button', { name: '进入报告' }))
    expect(screen.getByText('答案不对，再算一次。')).toBeTruthy()

    await unlock(user)
    expect(screen.getByText('学习报告')).toBeTruthy()
    expect(screen.getByText('还没有明显的声调混淆记录。')).toBeTruthy()
  })

  it('shows stats and only resets after confirming', async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<Parent progress={EMPTY} onBack={vi.fn()} onReset={onReset} />)

    await unlock(user)

    expect(screen.getAllByText('暂无记录')).toHaveLength(5)
    expect(screen.getByText(/练习样本还不多/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '清空本机练习记录' }))
    expect(onReset).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: '清空本机练习记录' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })

  it('returns home from the header without unlocking', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<Parent progress={EMPTY} onBack={onBack} onReset={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: '返回首页' }))

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(screen.getByText('家长入口')).toBeTruthy()
  })

  it('shows the answer-speed distribution from attemptsUsed', async () => {
    const user = userEvent.setup()
    const base = EMPTY
    const withAttempts: Progress = {
      ...base,
      attempts: [
        {
          ts: 1,
          level: 1,
          syllableId: 'ma_2',
          base: 'ma',
          initial: 'm',
          final: 'a',
          tone: 2,
          chosenTone: 2,
          correctFirstTry: true,
          hintUsed: false,
          attemptsUsed: 1
        },
        {
          ts: 2,
          level: 1,
          syllableId: 'ma_3',
          base: 'ma',
          initial: 'm',
          final: 'a',
          tone: 3,
          chosenTone: 1,
          correctFirstTry: false,
          hintUsed: true,
          attemptsUsed: 2
        },
        {
          ts: 3,
          level: 3,
          syllableId: 'guang_4',
          base: 'guang',
          initial: 'g',
          final: 'uang',
          tone: 4,
          chosenTone: 1,
          correctFirstTry: false,
          hintUsed: true,
          attemptsUsed: 4
        }
      ]
    }
    render(<Parent progress={withAttempts} onBack={vi.fn()} onReset={vi.fn()} />)

    await unlock(user)

    expect(screen.getByText('答题速度分布')).toBeTruthy()
    // first=1, second=1, third=0, revealed=1, unknown=0
    expect(screen.getByText('一次就答对')).toBeTruthy()
    expect(screen.getByText('全错被提示')).toBeTruthy()
  })
})
