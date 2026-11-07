// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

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

    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('.tone-card'))
    await user.click(cards[1])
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
    const cards = Array.from(first.container.querySelectorAll<HTMLButtonElement>('.tone-card'))
    await user.click(cards[1])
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

  it('opens the case report before starting the round', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))

    expect(screen.getByText('报案单')).toBeTruthy()
    expect(screen.getByText('声音幼儿园 · 王园长')).toBeTruthy()
    expect(container.querySelectorAll('.tone-card')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: '开始侦查' }))

    expect(container.querySelectorAll('.tone-card')).toHaveLength(4)
    expect(container.querySelectorAll('.clue-dot')).toHaveLength(4)
  })

  it('closes the case and lets the detective name the culprit', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))

    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('.tone-card'))
    await user.click(cards[1])
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    expect(screen.getByText('结案 · 案件 1')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /花猫花花/ }))

    expect(screen.getByText('案件告破！')).toBeTruthy()
    expect(screen.getByText(/你一次就找齐六顶帽子/)).toBeTruthy()
  })

  it('records case stars and unlocks the next case', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)

    await user.click(screen.getByRole('button', { name: /案件 1/ }))
    await user.click(screen.getByRole('button', { name: '开始侦查' }))
    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('.tone-card'))
    await user.click(cards[1])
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
    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('.tone-card'))
    await user.click(cards[0])
    await user.click(cards[2])
    await user.click(cards[3])
    await user.click(screen.getByRole('button', { name: '查看侦查结果' }))

    const saved = JSON.parse(localStorage.getItem('tone-detective-v1') ?? '{}')
    expect(saved.caseStars).toEqual({})
    expect(saved.badges).toContain('first_case')
    expect(saved.badges).not.toContain('case1_clear')
  })
})
