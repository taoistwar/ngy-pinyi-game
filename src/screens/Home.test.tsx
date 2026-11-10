// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Progress } from '../game/progress'
import { BADGES, emptyProgress, todayKey } from '../game/progress'
import { dailyCase, dailyCaseId } from '../game/daily'
import { MOLE_TURNS } from '../game/mole'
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
  return { ...emptyProgress(), ...overrides }
}

function renderHome(overrides: Partial<Parameters<typeof Home>[0]> = {}) {
  const onStart = vi.fn()
  const onCase = vi.fn()
  const onParent = vi.fn()
  const onEquip = vi.fn()
  const utils = render(
    <Home
      progress={progress()}
      onStart={onStart}
      onCase={onCase}
      onParent={onParent}
      onEquip={onEquip}
      {...overrides}
    />
  )
  return { ...utils, onStart, onCase, onParent, onEquip }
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
  it('shows full coverage on the practice tab and opens the daily mystery report', async () => {
    const user = userEvent.setup()
    const { onCase, onStart } = renderHome()

    await tapTab(user, '练习')
    expect(screen.getByText('1608')).toBeTruthy()
    expect(screen.getByText('402')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: '开始今日悬案' }))

    expect(onCase).toHaveBeenCalledWith({
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      storyId: dailyCaseId(todayKey()),
      difficulty: 'normal'
    })
    expect(onStart).not.toHaveBeenCalled()
  })

  it('previews the daily mystery with its report and suspects', () => {
    const today = dailyCase(todayKey())
    renderHome()

    expect(screen.getByText('今日悬案')).toBeTruthy()
    expect(screen.getByText(`${today.def.code} · ${today.def.title}`)).toBeTruthy()
    expect(screen.getByText(today.story.reporter)).toBeTruthy()
    expect(screen.getByText(`「${today.story.reporterLine}」`)).toBeTruthy()
    for (const suspect of today.story.suspects) {
      expect(screen.getByText(suspect.name)).toBeTruthy()
    }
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
    const { onStart, onCase } = renderHome()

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
    await user.click(screen.getByRole('button', { name: '开始今日悬案' }))
    expect(onCase).toHaveBeenLastCalledWith({
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      storyId: dailyCaseId(todayKey()),
      difficulty: 'hard'
    })
  })

  it('locks the daily mystery and reflects saved stats and badges', async () => {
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

    const daily = screen.getByRole('button', { name: '今日悬案已完成' })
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

describe('Home minigame entry', () => {
  it('does not render the minigame card when onMinigame is not provided', () => {
    renderHome()
    expect(document.querySelectorAll('.mode-card.mode-minigame')).toHaveLength(0)
  })

  it('opens the minigame with a real round config and no prototype wording', async () => {
    const user = userEvent.setup()
    const onMinigame = vi.fn()
    renderHome({ onMinigame })

    const card = document.querySelector<HTMLButtonElement>('.mode-card.mode-minigame')
    expect(card).toBeTruthy()
    expect(card!.textContent).toContain('声调打地鼠')
    expect(card!.textContent).not.toContain('原型')
    expect(card!.closest('.section')!.textContent).not.toContain('不存进度')

    await user.click(card!)
    expect(onMinigame).toHaveBeenCalledWith({
      mode: 1,
      count: MOLE_TURNS,
      filter: 'all',
      difficulty: 'normal'
    })
  })

  it('carries the selected range and tier into the minigame', async () => {
    const user = userEvent.setup()
    const onMinigame = vi.fn()
    renderHome({ onMinigame })

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: '整体认读' }))
    await user.click(screen.getByRole('button', { name: '轻松' }))
    await tapTab(user, '今日')
    await user.click(document.querySelector<HTMLButtonElement>('.mode-card.mode-minigame')!)

    expect(onMinigame).toHaveBeenCalledWith({
      mode: 1,
      count: MOLE_TURNS,
      filter: 'whole',
      difficulty: 'easy'
    })
  })
})

describe('Home streak and gear', () => {
  it('shows the current daily streak', () => {
    renderHome({ progress: progress({ dailyStreak: 3, lastDaily: todayKey() }) })

    expect(screen.getByText('连签 3 天')).toBeTruthy()
  })

  it('shows a nudge instead of a stale streak', () => {
    renderHome({ progress: progress({ dailyStreak: 4, lastDaily: '2000-01-01' }) })

    expect(screen.getByText('今天还没出勤，来破一桩悬案')).toBeTruthy()
  })

  it('draws the equipped gear on the mascot', () => {
    const { container } = renderHome({
      progress: progress({ equipped: { glasses: 'glasses_gold', lens: 'lens_gold' } })
    })

    expect(container.querySelector('.hero-mascot [data-glasses="gold"]')).toBeTruthy()
    expect(container.querySelector('.hero-mascot [data-lens="gold"]')).toBeTruthy()
  })

  it('lists detective gear in the profile tab and reports equip taps', async () => {
    const user = userEvent.setup()
    const onEquip = vi.fn()
    renderHome({ progress: progress({ dailyStreak: 3 }), onEquip })

    await tapTab(user, '我的')

    expect(screen.getByText('侦探装备')).toBeTruthy()
    expect(screen.getByText('解锁：集齐 10 枚徽章')).toBeTruthy()

    await user.click(screen.getByText('方框眼镜').closest('button') as HTMLButtonElement)
    expect(onEquip).toHaveBeenCalledWith('glasses', 'glasses_square')
  })
})

describe('Home mastery entry', () => {
  function activeMastery(count: number): import('../game/progress').MasteryState {
    const bases = ['ba', 'ma', 'pa', 'fa', 'da', 'ta', 'na', 'la', 'ga', 'ka']
    const state: import('../game/progress').MasteryState = {}
    for (let i = 0; i < count; i += 1) {
      state[`${bases[i % bases.length]}_tone_${(i % 4) + 1}`] = {
        state: 'active',
        firstTrySessions: [],
        lastErrorSession: 1
      }
    }
    return state
  }

  it('hides the entry when the active pool is below 5', async () => {
    const user = userEvent.setup()
    const { container } = renderHome({ progress: progress({ mastery: activeMastery(3) }) })

    await tapTab(user, '练习')
    expect(container.textContent).not.toContain('调调的挑战')
  })

  it('shows the entry at 5+ active and starts a mastery round', async () => {
    const user = userEvent.setup()
    const { container, onStart } = renderHome({
      progress: progress({ mastery: activeMastery(6), sessions: 4, attempts: [attempt()] })
    })

    await tapTab(user, '练习')
    const card = screen.getByText('调调的挑战').closest('button') as HTMLButtonElement
    expect(card).toBeTruthy()
    await user.click(card)
    expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ mastery: true, count: 10 }))
  })
})
