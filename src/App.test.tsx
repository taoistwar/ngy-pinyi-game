// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'
import { BY_BASE } from './data/syllables'
import { dailyCase } from './game/daily'
import { emptyProgress, todayKey } from './game/progress'
import { drawTone, installPointerEvent } from './test/trace'

installPointerEvent()

vi.mock('./game/audio', () => ({
  unlockAudio: vi.fn(),
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playToneContour: vi.fn(),
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playWord: vi.fn().mockResolvedValue(undefined),
  playFanfare: vi.fn(),
  playChestOpen: vi.fn(),
  speakNpc: vi.fn()
}))

vi.mock('./game/npc', () => ({
  localHint: vi.fn(() => ({
    emotion: 'think',
    line: '本地提示',
    hintLevel: 1,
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

vi.mock('./game/adaptive', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./game/adaptive')>()
  const { BY_BASE } = await import('./data/syllables')
  const group = BY_BASE.get('ma')
  if (!group) throw new Error('missing ma')
  return {
    ...actual,
    buildRound: vi.fn(() => [{ kind: 'tone', target: group[1], options: group }])
  }
})

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

afterEach(() => {
  cleanup()
})

async function tapTab(user: ReturnType<typeof userEvent.setup>, name: '今日' | '练习' | '我的') {
  await user.click(screen.getByRole('tab', { name }))
}

describe('App', () => {
  it('runs a one-question round, saves progress and returns home', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await tapTab(user, '练习')
    expect(screen.getByText('1608')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))

    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(screen.getByText('100%')).toBeTruthy()
    expect(screen.getByLabelText('获得 3 星')).toBeTruthy()
    expect(screen.getByText('本局得分 10 分')).toBeTruthy()

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.attempts).toHaveLength(1)
    expect(saved.score).toBe(10)
    expect(saved.attempts[0]).toMatchObject({ level: 1, base: 'ma', tone: 2 })
    expect(saved.badges).toEqual(expect.arrayContaining(['first_case', 'three_star']))
    expect(saved.badges).not.toContain('case1_clear')

    // 个人错项接线：一局结算后 sessions 计数 +1，mastery 字段落库（首答对 → 无 active 错项）
    expect(saved.sessions).toBe(1)
    expect(saved.mastery).toEqual({})
    expect(saved.attempts[0].attemptsUsed).toBe(1)

    const homeButtons = screen.getAllByRole('button', { name: '返回首页' })
    await user.click(homeButtons[homeButtons.length - 1])
    await tapTab(user, '我的')
    expect(container.querySelectorAll('.badge-item.is-earned')).toHaveLength(2)
  })

  it('shows the saved report after a remount', async () => {
    const first = render(<App />)
    const user = userEvent.setup()

    await tapTab(user, '练习')
    await user.click(screen.getByRole('button', { name: /单音节辨调/ }))
    drawTone(first.container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))
    const homeButtons = screen.getAllByRole('button', { name: '返回首页' })
    await user.click(homeButtons[homeButtons.length - 1])

    first.unmount()
    const second = render(<App />)

    await tapTab(user, '我的')
    expect(second.container.querySelectorAll('.badge-item.is-earned')).toHaveLength(2)
    const todayLabel = screen.getByText('今日练习')
    expect(todayLabel.previousElementSibling?.textContent).toBe('1')
  })

  it('runs the daily mystery from the report to the accusation', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const today = dailyCase(todayKey())

    await user.click(screen.getByRole('button', { name: '开始今日悬案' }))
    expect(screen.getByText(`今日悬案 · ${today.def.code}`)).toBeTruthy()
    expect(screen.getByText(today.story.reporter)).toBeTruthy()
    expect(container.querySelectorAll('.tone-trace')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(screen.getByText('结案 · 今日悬案')).toBeTruthy()

    const culprit = today.story.suspects[today.story.culprit].name
    await user.click(screen.getByRole('button', { name: new RegExp(culprit) }))
    expect(screen.getByText('案件告破！')).toBeTruthy()

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.dailyCount).toBe(1)
    expect(saved.lastDaily).toBe(todayKey())
    expect(saved.caseStars).toEqual({})
    expect(saved.badges).not.toContain(`${today.id}_clear`)

    const homeButtons = screen.getAllByRole('button', { name: '返回首页' })
    await user.click(homeButtons[homeButtons.length - 1])
    expect(screen.getByRole('button', { name: '今日悬案已完成' })).toHaveProperty('disabled', true)
  })

  it('opens the case report before starting the round', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))

    expect(screen.getByText('报案单')).toBeTruthy()
    expect(screen.getByText('声音幼儿园 · 王园长')).toBeTruthy()
    expect(container.querySelectorAll('.tone-trace')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: '开始侦查' }))

    expect(container.querySelectorAll('.tone-trace')).toHaveLength(1)
    expect(container.querySelectorAll('.clue-dot')).toHaveLength(4)
  })

  it('closes the case and lets the detective name the culprit', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))

    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(screen.getByText('结案 · 案件 1')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /花猫花花/ }))

    expect(screen.getByText('案件告破！')).toBeTruthy()
    expect(screen.getByText(/你一次就找齐六顶帽子/)).toBeTruthy()
  })

  it('leaves the minigame before any record without touching the save', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(localStorage.getItem('tone-detective-v1')).toBeNull()

    await user.click(document.querySelector<HTMLButtonElement>('.mode-card.mode-minigame') as HTMLButtonElement)

    expect(screen.getByText('声调打地鼠')).toBeTruthy()
    expect(document.querySelectorAll('.mole-hole')).toHaveLength(5)

    await user.click(screen.getByRole('button', { name: '返回' }))

    expect(screen.getByText('案件地图')).toBeTruthy()
    expect(localStorage.getItem('tone-detective-v1')).toBeNull()
  })

  it('saves a minigame round into the record and replays it as a fresh round', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const target = BY_BASE.get('ma')![1].pinyin

    function targetCard() {
      return Array.from(
        container.querySelectorAll<HTMLButtonElement>('.mole-card.is-up')
      ).find((card) => card.textContent === target) as HTMLButtonElement
    }

    await user.click(document.querySelector<HTMLButtonElement>('.mode-card.mode-minigame') as HTMLButtonElement)
    expect(screen.getByText(/计入积分/)).toBeTruthy()
    expect(screen.queryByText(/试玩原型/)).toBeNull()

    await user.click(targetCard())
    await screen.findByText('收工！')

    expect(screen.queryByText('侦查报告')).toBeNull()
    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.attempts).toHaveLength(1)
    expect(saved.attempts[0]).toMatchObject({ level: 1, base: 'ma', tone: 2, correctFirstTry: true })
    expect(saved.score).toBe(5)
    expect(saved.badges).toContain('first_case')
    expect(saved.perfectRounds).toBe(1)
    expect(saved.dailyCount).toBe(0)
    expect(saved.lastDaily).toBeNull()
    expect(saved.caseStars).toEqual({})

    await user.click(screen.getByRole('button', { name: '再来一局' }))
    expect(screen.getByText('第 1 / 1 只')).toBeTruthy()
    expect(screen.getByText('得分 0')).toBeTruthy()

    await user.click(targetCard())
    await screen.findByText('收工！')

    const replayed = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(replayed.attempts).toHaveLength(2)
    expect(replayed.score).toBe(10)

    await user.click(screen.getByRole('button', { name: '返回首页' }))
    expect(screen.getByText('案件地图')).toBeTruthy()
  })

  it('feeds a minigame wrong tap into the personal error pool and promotes it on a clean replay', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const group = BY_BASE.get('ma')!
    const target = group[1].pinyin

    function upCards() {
      return Array.from(container.querySelectorAll<HTMLButtonElement>('.mole-card.is-up'))
    }

    await user.click(document.querySelector<HTMLButtonElement>('.mode-card.mode-minigame') as HTMLButtonElement)
    await user.click(upCards().find((card) => card.textContent !== target) as HTMLButtonElement)
    await user.click(upCards().find((card) => card.textContent === target) as HTMLButtonElement)
    await screen.findByText('收工！')

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.sessions).toBe(1)
    expect(saved.attempts[0]).toMatchObject({ attemptsUsed: 2, npcUsed: false, timedOut: false })
    expect(saved.mastery).toEqual({
      ma_tone_2: { state: 'active', firstTrySessions: [], lastErrorSession: 1 }
    })

    await user.click(screen.getByRole('button', { name: '再来一局' }))
    await user.click(upCards().find((card) => card.textContent === target) as HTMLButtonElement)
    await screen.findByText('收工！')

    const replayed = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(replayed.sessions).toBe(2)
    expect(replayed.mastery.ma_tone_2).toEqual({
      state: 'active',
      firstTrySessions: [2],
      lastErrorSession: 1
    })
  })

  it('records case stars and unlocks the next case', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.caseStars).toEqual({ case1: 3 })
    expect(saved.badges).toContain('case1_clear')

    const homeButtons = screen.getAllByRole('button', { name: '返回首页' })
    await user.click(homeButtons[homeButtons.length - 1])

    const caseCards = Array.from(container.querySelectorAll<HTMLButtonElement>('.case-card'))
    expect(caseCards[0].textContent).toContain('★★★')
    expect(caseCards[1].disabled).toBe(false)
    await tapTab(user, '我的')
    expect(container.querySelectorAll('.badge-item.is-earned')).toHaveLength(3)
  })

  it('does not award a case badge without at least one star', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    drawTone(container, 1)
    drawTone(container, 3)
    drawTone(container, 4)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.caseStars).toEqual({})
    expect(saved.badges).toContain('first_case')
    expect(saved.badges).not.toContain('case1_clear')
  })
})

describe('App streak and gear goals', () => {
  it('extends the daily streak and counts a flawless round', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: '开始今日悬案' }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.dailyStreak).toBe(1)
    expect(saved.perfectRounds).toBe(1)
  })

  it('celebrates the streak and the gear it unlocks', async () => {
    const yesterday = todayKey(new Date(Date.now() - 24 * 60 * 60 * 1000))
    localStorage.setItem(
      'tone-detective-v1',
      JSON.stringify({
        ...emptyProgress(),
        dailyStreak: 2,
        lastDaily: yesterday,
        equipped: { glasses: 'glasses_gold', lens: 'lens_wood' }
      })
    )

    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: '开始今日悬案' }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    drawTone(container, 2)
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(screen.getByText('连签 3 天，明天继续保持')).toBeTruthy()
    expect(screen.getByText('新装备到手')).toBeTruthy()
    expect(screen.getByText('方框眼镜')).toBeTruthy()
    expect(container.querySelector('.result-hero .mascot [data-glasses="gold"]')).toBeTruthy()
  })

  it('equips unlocked gear from the profile tab and saves it', async () => {
    localStorage.setItem(
      'tone-detective-v1',
      JSON.stringify({ ...emptyProgress(), dailyStreak: 3 })
    )

    const user = userEvent.setup()
    const { container } = render(<App />)

    await tapTab(user, '我的')
    await user.click(screen.getByText('方框眼镜').closest('button') as HTMLButtonElement)

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.equipped.glasses).toBe('glasses_square')
    expect(container.querySelector('.hero-mascot [data-glasses="square"]')).toBeTruthy()
  })
})
