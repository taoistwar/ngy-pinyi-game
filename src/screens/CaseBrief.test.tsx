// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RoundConfig } from '../game/adaptive'
import { speakNpc } from '../game/audio'
import { storyFor } from '../game/case-stories'
import { CaseBrief } from './CaseBrief'

vi.mock('../game/audio', () => ({ speakNpc: vi.fn() }))

const CONFIG: RoundConfig = { mode: 1, count: 10, filter: 'all', caseId: 'case1' }

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('CaseBrief', () => {
  it('shows the report, the opening note and the suspect lineup', () => {
    render(<CaseBrief config={CONFIG} onStart={vi.fn()} onBack={vi.fn()} />)

    expect(screen.getByText('案件 1 · 单韵母与四声')).toBeTruthy()
    expect(screen.getByText('声音幼儿园 · 王园长')).toBeTruthy()
    expect(screen.getByText(/六顶声调帽子/)).toBeTruthy()
    expect(screen.getByText(/请侦探在案发现场留下线索/)).toBeTruthy()
    expect(screen.getByText(/毛茸茸的脚印/)).toBeTruthy()
    expect(screen.getByRole('list')).toBeTruthy()
    expect(screen.getByText('花猫花花')).toBeTruthy()
  })

  it('starts the prepared round config from the report', () => {
    const onStart = vi.fn()
    render(<CaseBrief config={CONFIG} onStart={onStart} onBack={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: '开始侦查' }))

    expect(onStart).toHaveBeenCalledWith(CONFIG)
  })

  it('goes back without starting', () => {
    const onBack = vi.fn()
    const onStart = vi.fn()
    render(<CaseBrief config={CONFIG} onStart={onStart} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: '返回地图' }))

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(onStart).not.toHaveBeenCalled()
  })

  it('opens as the daily mystery when the round only has a story', () => {
    const onStart = vi.fn()
    const daily: RoundConfig = {
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      storyId: 'case2'
    }
    render(<CaseBrief config={daily} onStart={onStart} onBack={vi.fn()} />)

    expect(screen.getByText('今日悬案')).toBeTruthy()
    expect(screen.getByText('今日悬案 · 案件 2')).toBeTruthy()
    expect(screen.getByText(/八块声母砖/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: '开始侦查' }))
    expect(onStart).toHaveBeenCalledWith(daily)
  })

  it('renders nothing for a case without a story', () => {
    const { container } = render(
      <CaseBrief
        config={{ ...CONFIG, caseId: 'nope' as never }}
        onStart={vi.fn()}
        onBack={vi.fn()}
      />
    )

    expect(container.textContent).toBe('')
  })

  it('opens every case as the interactive file board with tappable suspects', async () => {
    const user = userEvent.setup()
    render(<CaseBrief config={CONFIG} onStart={vi.fn()} onBack={vi.fn()} />)
    const story = storyFor('case1')!
    const first = story.suspects[0]

    expect(screen.getByText('报案单')).toBeTruthy()
    expect(screen.getByText(/先听报案/)).toBeTruthy()
    expect(screen.getByText('10 题')).toBeTruthy()
    expect(screen.getByText(`${story.clues.length} 张`)).toBeTruthy()
    expect(screen.queryByText(new RegExp(first.look))).toBeNull()

    await user.click(screen.getByRole('button', { name: new RegExp(first.name) }))

    expect(screen.getByText(new RegExp(first.look))).toBeTruthy()
    expect(speakNpc).toHaveBeenCalledWith(`${first.name}，${first.look}`)
    expect(screen.getByText('已查 1/3')).toBeTruthy()
  })

  it('reads the whole report aloud from the board listen button', async () => {
    const user = userEvent.setup()
    render(<CaseBrief config={CONFIG} onStart={vi.fn()} onBack={vi.fn()} />)
    const story = storyFor('case1')!

    await user.click(screen.getByRole('button', { name: /听报案/ }))

    expect(speakNpc).toHaveBeenCalledWith(`${story.reporterLine}${story.brief}`)
  })

  it('keeps the daily stamp on the interactive board for daily rounds', () => {
    const daily: RoundConfig = {
      mode: 1,
      count: 5,
      filter: 'all',
      daily: true,
      storyId: 'case2'
    }
    render(<CaseBrief config={daily} onStart={vi.fn()} onBack={vi.fn()} />)

    expect(screen.getByText('今日悬案')).toBeTruthy()
    expect(screen.getByText('已查 0/3')).toBeTruthy()
    expect(screen.getByRole('button', { name: /听报案/ })).toBeTruthy()
    expect(screen.getAllByRole('list')).toHaveLength(1)
  })
})
