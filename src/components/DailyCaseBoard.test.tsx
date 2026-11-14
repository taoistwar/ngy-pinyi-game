// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { dailyCase } from '../game/daily'
import { speakNpc } from '../game/audio'
import { DailyCaseBoard } from './DailyCaseBoard'

vi.mock('../game/audio', () => ({ speakNpc: vi.fn() }))

const daily = dailyCase('2026-11-13')

function renderBoard(overrides: Partial<Parameters<typeof DailyCaseBoard>[0]> = {}) {
  const onStart = vi.fn()
  const utils = render(
    <DailyCaseBoard
      daily={daily}
      solved={false}
      questionCount={5}
      onStart={onStart}
      {...overrides}
    />
  )
  return { ...utils, onStart }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('DailyCaseBoard', () => {
  it('shows the case file with the report, suspect photos and the mission path', () => {
    renderBoard()

    expect(screen.getByText(/案件档案/)).toBeTruthy()
    expect(screen.getByText('待侦破')).toBeTruthy()
    expect(screen.getByText(daily.story.reporter)).toBeTruthy()
    expect(screen.getByText(`「${daily.story.reporterLine}」`)).toBeTruthy()
    expect(screen.getByText(daily.story.emoji)).toBeTruthy()
    for (const suspect of daily.story.suspects) {
      expect(screen.getByText(suspect.name)).toBeTruthy()
      expect(screen.getByText(suspect.emoji)).toBeTruthy()
    }
    expect(screen.getByText('听声音')).toBeTruthy()
    expect(screen.getByText('集线索')).toBeTruthy()
    expect(screen.getByText('抓真凶')).toBeTruthy()
    expect(screen.getByText('5 题')).toBeTruthy()
    expect(screen.getByText(`${daily.story.clues.length} 张`)).toBeTruthy()
    expect(screen.getByRole('button', { name: /出发破案/ })).toBeTruthy()
  })

  it('reveals a suspect trait on tap, marks it inspected and reads it aloud', async () => {
    const user = userEvent.setup()
    const { container } = renderBoard()
    const first = daily.story.suspects[0]

    expect(screen.queryByText(new RegExp(first.look))).toBeNull()
    await user.click(screen.getByRole('button', { name: new RegExp(first.name) }))

    expect(screen.getByText(new RegExp(first.look))).toBeTruthy()
    expect(speakNpc).toHaveBeenCalledWith(`${first.name}，${first.look}`)
    expect(screen.getByText('已查 1/3')).toBeTruthy()
    expect(container.querySelectorAll('.case-board-suspect.is-viewed')).toHaveLength(1)
  })

  it('counts each suspect only once even when tapped twice', async () => {
    const user = userEvent.setup()
    renderBoard()
    const first = daily.story.suspects[0]

    await user.click(screen.getByRole('button', { name: new RegExp(first.name) }))
    await user.click(screen.getByRole('button', { name: new RegExp(first.name) }))

    expect(screen.getByText('已查 1/3')).toBeTruthy()
  })

  it('guides the child step by step until every suspect has been inspected', async () => {
    const user = userEvent.setup()
    renderBoard()

    expect(screen.getByText(/先听报案/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: new RegExp(daily.story.suspects[0].name) }))
    expect(screen.getByText(/还差 2 个/)).toBeTruthy()

    for (const suspect of daily.story.suspects.slice(1)) {
      await user.click(screen.getByRole('button', { name: new RegExp(suspect.name) }))
    }
    expect(screen.getByText('已查 3/3')).toBeTruthy()
    expect(screen.getByText(/出发破案吧/)).toBeTruthy()
  })

  it('reads the whole report aloud from the listen button', async () => {
    const user = userEvent.setup()
    renderBoard()

    await user.click(screen.getByRole('button', { name: /听报案/ }))

    expect(speakNpc).toHaveBeenCalledWith(`${daily.story.reporterLine}${daily.story.brief}`)
  })

  it('starts the daily round from the big action button', async () => {
    const user = userEvent.setup()
    const { onStart } = renderBoard()

    await user.click(screen.getByRole('button', { name: /出发破案/ }))

    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('locks the board and celebrates once the case is solved', () => {
    renderBoard({ solved: true })

    expect(screen.getByText('已破案')).toBeTruthy()
    expect(screen.queryByText('待侦破')).toBeNull()
    const cta = screen.getByRole('button', { name: /明天换新案/ })
    expect(cta).toHaveProperty('disabled', true)
    expect(screen.getByText(/明天再来接新案子/)).toBeTruthy()
  })

  it('takes a custom stamp, CTA label and the full brief for case-file rounds', () => {
    renderBoard({ stampLabel: '报案单', ctaLabel: '开始侦查', detail: true })

    expect(screen.getByText('报案单')).toBeTruthy()
    expect(screen.queryByText('待侦破')).toBeNull()
    expect(screen.getByRole('button', { name: '开始侦查' })).toBeTruthy()
    expect(screen.getByText(daily.story.brief)).toBeTruthy()
    expect(screen.getByText(daily.story.opening)).toBeTruthy()
    expect(screen.getAllByRole('list')).toHaveLength(1)
    expect(screen.getByRole('group', { name: '破案三步' })).toBeTruthy()
  })

  it('keeps the daily defaults when no labels or detail are given', () => {
    renderBoard()

    expect(screen.getByText('待侦破')).toBeTruthy()
    expect(screen.getByRole('button', { name: /出发破案/ })).toBeTruthy()
    expect(screen.queryByText(daily.story.brief)).toBeNull()
    expect(screen.queryByText(daily.story.opening)).toBeNull()
  })
})