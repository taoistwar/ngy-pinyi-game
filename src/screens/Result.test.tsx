// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RoundSummary } from '../game/round'
import { Result } from './Result'

const CONFIG = { mode: 1 as const, count: 1, filter: 'all' as const }

function summary(overrides: Partial<RoundSummary> = {}): RoundSummary {
  return {
    config: CONFIG,
    results: [
      { id: 'ma_2', label: 'mā', expected: '二声', chosen: '二声', correct: true, points: 10 }
    ],
    attempts: [],
    score: 10,
    ...overrides
  }
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Result', () => {
  it('lists wrong answers and lets the child replay or go home', async () => {
    const user = userEvent.setup()
    const onReplay = vi.fn()
    const onHome = vi.fn()
    render(
      <Result
        summary={summary({
          results: [
            {
              id: 'ma_2',
              label: 'mā',
              expected: '二声',
              chosen: '一声',
              correct: false,
              points: 0
            }
          ]
        })}
        onReplay={onReplay}
        onHome={onHome}
        totalScore={0}
      />
    )

    expect(screen.getByLabelText('获得 0 星')).toBeTruthy()
    expect(screen.getByText('需要再听一次')).toBeTruthy()
    expect(screen.getByText('mā')).toBeTruthy()
    expect(screen.getByText('二声')).toBeTruthy()
    expect(screen.getByText('你选：一声')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '再来一局' }))
    expect(onReplay).toHaveBeenCalledTimes(1)

    const homeButtons = screen.getAllByRole('button', { name: '返回首页' })
    await user.click(homeButtons[homeButtons.length - 1])
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it('celebrates a perfect round and marks the daily check-in', () => {
    render(
      <Result
        summary={summary({ config: { ...CONFIG, daily: true } })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
      />
    )

    expect(screen.getByLabelText('获得 3 星')).toBeTruthy()
    expect(screen.getByText('全对，没有漏掉的线索')).toBeTruthy()
    expect(screen.getByText('今日悬案已完成')).toBeTruthy()
  })

  it('labels a answer given after the window instead of showing a wrong choice', () => {
    render(
      <Result
        summary={summary({
          results: [
            {
              id: 'ma_2',
              label: 'mā',
              expected: '二声',
              chosen: '二声',
              correct: false,
              points: 5,
              timedOut: true
            }
          ]
        })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={5}
      />
    )

    expect(screen.getByText('超时后作答')).toBeTruthy()
    expect(screen.queryByText(/你选/)).toBeNull()
  })

  it('shows the round score and the accumulated score', () => {
    render(
      <Result
        summary={summary({
          results: [
            { id: 'a', label: 'mā', expected: '一声', chosen: '一声', correct: true, points: 10 },
            { id: 'b', label: 'má', expected: '二声', chosen: 'má', correct: false, points: 5 },
            { id: 'c', label: 'mǎ', expected: '三声', chosen: '一声', correct: false, points: 0 }
          ],
          score: 15
        })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={120}
      />
    )

    expect(screen.getByText('本局得分 15 分')).toBeTruthy()
    expect(screen.getByText('累计积分 120')).toBeTruthy()
  })

  it('pops a treasure chest only when at least one star is earned', () => {
    vi.useFakeTimers()
    const { container } = render(
      <Result summary={summary()} onReplay={vi.fn()} onHome={vi.fn()} totalScore={10} />
    )

    const chest = container.querySelector('.chest-overlay')
    expect(chest).toBeTruthy()
    expect(chest?.classList.contains('is-open')).toBe(false)

    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(chest?.classList.contains('is-open')).toBe(true)

    vi.useRealTimers()
    cleanup()

    const zeroStar = render(
      <Result
        summary={summary({
          results: [
            {
              id: 'ma_2',
              label: 'mā',
              expected: '二声',
              chosen: '一声',
              correct: false,
              points: 0
            }
          ]
        })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={0}
      />
    )
    expect(zeroStar.container.querySelector('.chest-overlay')).toBeNull()
  })

  it('celebrates the daily check-in with a fanfare overlay', () => {
    render(
      <Result
        summary={summary({ config: { ...CONFIG, daily: true } })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
      />
    )

    expect(screen.getByText('今日悬案完成！')).toBeTruthy()
  })

  it('closes the daily mystery with clue cards and suspects', () => {
    const { container } = render(
      <Result
        summary={summary({ config: { ...CONFIG, daily: true, storyId: 'case2' } })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
      />
    )

    expect(screen.getByText('结案 · 今日悬案')).toBeTruthy()
    expect(screen.getByText('声母第一组')).toBeTruthy()
    expect(screen.getByText('小猴蹦蹦')).toBeTruthy()
    expect(container.querySelectorAll('.clue-card')).toHaveLength(4)
    expect(container.querySelectorAll('.suspect-card')).toHaveLength(3)
  })

  it('closes the case with every clue card when the round is a case', () => {
    const { container } = render(
      <Result
        summary={summary({ config: { ...CONFIG, caseId: 'case1' } })}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
      />
    )

    expect(screen.getByText('结案 · 案件 1')).toBeTruthy()
    expect(container.querySelectorAll('.clue-card')).toHaveLength(4)
    expect(container.querySelectorAll('.clue-card.is-found')).toHaveLength(4)
    expect(container.querySelectorAll('.suspect-card')).toHaveLength(3)
  })

  it('shows no closing section for a free practice round', () => {
    const { container } = render(
      <Result summary={summary()} onReplay={vi.fn()} onHome={vi.fn()} totalScore={10} />
    )

    expect(container.querySelector('.case-closing')).toBeNull()
  })
})

describe('Result goals and gear rewards', () => {
  it('celebrates the daily streak', () => {
    render(
      <Result
        summary={summary()}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
        streak={4}
      />
    )

    expect(screen.getByText('连签 4 天，明天继续保持')).toBeTruthy()
  })

  it('does not mention the streak when today was not a check-in', () => {
    render(
      <Result
        summary={summary()}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
        streak={0}
      />
    )

    expect(screen.queryByText(/连签/)).toBeNull()
  })

  it('shows the gear unlocked by this round', () => {
    render(
      <Result
        summary={summary()}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
        newGear={['glasses_square', 'lens_gold']}
      />
    )

    expect(screen.getByText('新装备到手')).toBeTruthy()
    expect(screen.getByText('方框眼镜')).toBeTruthy()
    expect(screen.getByText('星徽放大镜')).toBeTruthy()
  })

  it('shows the gear the detective is wearing', () => {
    const { container } = render(
      <Result
        summary={summary()}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
        glasses="gold"
        lens="brass"
      />
    )

    expect(container.querySelector('.result-hero .mascot [data-glasses="gold"]')).toBeTruthy()
    expect(container.querySelector('.result-hero .mascot [data-lens="brass"]')).toBeTruthy()
  })

  it('hides the gear reward when nothing was unlocked', () => {
    render(
      <Result
        summary={summary()}
        onReplay={vi.fn()}
        onHome={vi.fn()}
        totalScore={10}
        newGear={[]}
      />
    )

    expect(screen.queryByText('新装备到手')).toBeNull()
  })
})
