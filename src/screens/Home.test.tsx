// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Progress } from '../game/progress'
import { BADGES, todayKey } from '../game/progress'
import { Home } from './Home'

function attempt(ts = Date.now(), correctFirstTry = true) {
  return {
    ts,
    level: 1 as const,
    syllableId: 'ma_2',
    base: 'ma',
    initial: 'm',
    final: 'a',
    tone: 2 as const,
    chosenTone: 2 as const,
    correctFirstTry,
    hintUsed: false
  }
}

function progress(overrides: Partial<Progress> = {}): Progress {
  return {
    attempts: [],
    badges: [],
    dailyCount: 0,
    lastDaily: null,
    caseStars: {},
    score: 0,
    ...overrides
  }
}

function renderHome(overrides: Partial<Parameters<typeof Home>[0]> = {}) {
  const onStart = vi.fn()
  const onCase = vi.fn()
  const onParent = vi.fn()
  const utils = render(
    <Home
      progress={progress()}
      onStart={onStart}
      onCase={onCase}
      onParent={onParent}
      {...overrides}
    />
  )
  return { ...utils, onStart, onCase, onParent }
}

async function tapTab(user: ReturnType<typeof userEvent.setup>, name: '今日' | '练习' | '我的') {
  await user.click(screen.getByRole('tab', { name }))
}

afterEach(() => {
  cleanup()
})

describe('Home tabs', () => {
  it('shows the today pane by default and switches panes via the tab bar', async () => {
    const user = userEvent.setup()
    renderHome()

    expect(screen.getByText('案件地图')).toBeTruthy()
    expect(screen.getByRole('tab', { name: '今日' }).classList).toContain('is-active')
    expect(screen.queryByText('选择练习范围')).toBeNull()
    expect(screen.queryByText('我的侦查记录')).toBeNull()

    await tapTab(user, '练习')
    expect(screen.getByText('选择练习范围')).toBeTruthy()
    expect(screen.queryByText('案件地图')).toBeNull()

    await tapTab(user, '我的')
    expect(screen.getByText('我的侦查记录')).toBeTruthy()
    expect(screen.queryByText('选择练习范围')).toBeNull()
  })

  it('keeps range and difficulty selections while switching tabs', async () => {
    const user = userEvent.setup()
    const { onStart } = renderHome()

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: '三拼' }))
    await tapTab(user, '今日')
    await tapTab(user, '练习')

    expect(screen.getByRole('button', { name: '三拼' }).classList).toContain('is-active')
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 1,
      count: 10,
      filter: 'triple',
      difficulty: 'normal'
    })
  })
})

describe('Home', () => {
  it('shows full coverage on the practice tab and starts the daily round', async () => {
    const user = userEvent.setup()
    const { onStart } = renderHome()

    await tapTab(user, '练习')
    expect(screen.getByText('1608')).toBeTruthy()
    expect(screen.getByText('402')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '开始今日侦查' }))

    expect(onStart).toHaveBeenCalledWith({
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      difficulty: 'normal'
    })
  })

  it('carries the selected range into syllable modes but not the word mode', async () => {
    const user = userEvent.setup()
    const { onStart } = renderHome()

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: '三拼' }))
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 1,
      count: 10,
      filter: 'triple',
      difficulty: 'normal'
    })

    await user.click(screen.getByRole('button', { name: /听音拼写/ }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 3,
      count: 8,
      filter: 'triple',
      difficulty: 'normal'
    })

    await user.click(screen.getByRole('button', { name: /词语辨调/ }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 2,
      count: 8,
      filter: 'all',
      difficulty: 'normal'
    })
  })

  it('carries the selected difficulty into normal and daily rounds', async () => {
    const user = userEvent.setup()
    const { onStart } = renderHome()

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: '轻松' }))
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 1,
      count: 10,
      filter: 'all',
      difficulty: 'easy'
    })

    await user.click(screen.getByRole('button', { name: '困难' }))
    await tapTab(user, '今日')
    await user.click(screen.getByRole('button', { name: '开始今日侦查' }))
    expect(onStart).toHaveBeenLastCalledWith({
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      difficulty: 'hard'
    })
  })

  it('locks the daily round and reflects saved stats and badges', async () => {
    const user = userEvent.setup()
    const today = todayKey()
    renderHome({
      progress: progress({
        attempts: [attempt(Date.now(), true), attempt(Date.now(), false)],
        badges: ['first_case'],
        dailyCount: 1,
        lastDaily: today
      })
    })

    const daily = screen.getByRole('button', { name: '今日侦查已完成' })
    expect(daily).toHaveProperty('disabled', true)

    await tapTab(user, '我的')
    expect(screen.getByText('50%')).toBeTruthy()
    expect(document.querySelectorAll('.badge-item.is-earned')).toHaveLength(1)
    expect(document.querySelectorAll('.badge-item.is-locked')).toHaveLength(BADGES.length - 1)
  })

  it('shows the accumulated score', async () => {
    const user = userEvent.setup()
    renderHome({ progress: progress({ score: 120 }) })

    await tapTab(user, '我的')
    expect(screen.getByText('累计积分')).toBeTruthy()
    expect(screen.getByText('120')).toBeTruthy()
  })

  it('shows the detective level and badges needed for the next one', async () => {
    const user = userEvent.setup()
    renderHome({ progress: progress({ badges: ['first_case'] }) })

    await tapTab(user, '我的')
    expect(screen.getByText('正式侦探')).toBeTruthy()
    expect(screen.getByText('再获得 6 枚徽章升级')).toBeTruthy()
  })

  it('marks the top level after every badge is earned', async () => {
    const user = userEvent.setup()
    renderHome({ progress: progress({ badges: BADGES.map((badge) => badge.id) }) })

    await tapTab(user, '我的')
    expect(screen.getByText('金牌侦探')).toBeTruthy()
    expect(screen.getByText('徽章已集齐')).toBeTruthy()
  })

  it('groups case badges in the badge wall', async () => {
    const user = userEvent.setup()
    renderHome({ progress: progress({ badges: ['case1_clear'] }) })

    await tapTab(user, '我的')
    const caseBadges = Array.from(document.querySelectorAll('.case-badge-grid .badge-item'))
    expect(caseBadges).toHaveLength(9)
    expect(document.querySelectorAll('.case-badge-grid .badge-item.is-earned')).toHaveLength(1)
    expect(caseBadges[0].textContent).toContain('单韵母与四声')
  })

  it('suggests and applies a harder difficulty after consistent success', async () => {
    const user = userEvent.setup()
    const history = Array.from({ length: 16 }, (_, index) => ({
      ...attempt(Date.now(), index < 14),
      difficulty: 'normal' as const
    }))
    const { onStart } = renderHome({ progress: progress({ attempts: history }) })

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: '最近表现不错，试试困难？' }))
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))

    expect(onStart).toHaveBeenLastCalledWith({
      mode: 1,
      count: 10,
      filter: 'all',
      difficulty: 'hard'
    })
  })

  it('locks cases until the previous case earns a star', () => {
    renderHome()

    const cards = Array.from(document.querySelectorAll<HTMLButtonElement>('.case-card'))

    expect(cards).toHaveLength(9)
    expect(cards[0].disabled).toBe(false)
    expect(cards[1].disabled).toBe(true)
    expect(cards[0].textContent).toContain('☆☆☆')
    expect(cards[1].textContent).toContain('未解锁')
    expect(cards[0].querySelector('.case-silhouette')).toBeNull()
    expect(cards[1].querySelector('.case-silhouette')).toBeTruthy()
  })

  it('opens the case report with its own round config', async () => {
    const user = userEvent.setup()
    const { onCase, onStart } = renderHome()

    await user.click(screen.getByRole('button', { name: /案件 1/ }))

    expect(onCase).toHaveBeenCalledWith({
      mode: 1,
      count: 10,
      filter: 'all',
      difficulty: 'normal',
      caseId: 'case1'
    })
    expect(onStart).not.toHaveBeenCalled()
  })

  it('shows earned stars and unlocks the following cases', () => {
    renderHome({ progress: progress({ caseStars: { case1: 3, case2: 2 } }) })

    const cards = Array.from(document.querySelectorAll<HTMLButtonElement>('.case-card'))

    expect(cards[0].textContent).toContain('★★★')
    expect(cards[1].textContent).toContain('★★☆')
    expect(cards[1].disabled).toBe(false)
    expect(cards[2].disabled).toBe(false)
    expect(cards[3].disabled).toBe(true)
  })

  it('does not render the adventure entry card when onAdventure is not provided', () => {
    renderHome()
    expect(document.querySelectorAll('.mode-card.mode-adventure')).toHaveLength(0)
  })

  it('renders the adventure entry card and passes the round config when onAdventure is provided', async () => {
    const user = userEvent.setup()
    const onAdventure = vi.fn()
    renderHome({ onAdventure })

    const card = document.querySelector<HTMLButtonElement>('.mode-card.mode-adventure')
    expect(card).toBeTruthy()
    expect(card!.textContent).toContain('声调冒险')

    await user.click(card!)
    expect(onAdventure).toHaveBeenCalledWith({
      mode: 1,
      count: 3,
      filter: 'all',
      difficulty: 'normal'
    })
  })
})
