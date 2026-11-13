// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { RoundConfig } from '../game/adaptive'
import { emptyProgress, type Progress } from '../game/progress'
import { Play } from './Play'

vi.mock('../game/audio', () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playFanfare: vi.fn(),
  speakNpc: vi.fn()
}))

vi.mock('../game/npc', () => ({
  localHint: vi.fn(() => ({
    emotion: 'think',
    line: '提示',
    hintLevel: 1,
    highlight: 'replay_button'
  })),
  askNpc: vi.fn(() => new Promise(() => {})),
  cheerReply: vi.fn(() => ({ emotion: 'cheer', line: '好耳朵', hintLevel: 0, highlight: 'none' })),
  comboReply: vi.fn((combo: number) => ({
    emotion: 'cheer',
    line: `连对 ${combo} 题`,
    hintLevel: 0,
    highlight: 'none'
  }))
}))

vi.mock('../game/issue', () => ({
  reportQuestion: vi.fn().mockResolvedValue({ ok: true, number: 1, url: '' })
}))

const CONFIG: RoundConfig = { mode: 3, count: 2, filter: 'all', mastery: true }

function masteryProgress(): Progress {
  const progress = emptyProgress()
  progress.mastery = {
    ma_spell_initial: { state: 'active', firstTrySessions: [], lastErrorSession: 1 },
    ba_spell_final: { state: 'active', firstTrySessions: [], lastErrorSession: 1 }
  }
  return progress
}

function answerCurrent(container: HTMLElement) {
  Array.from(container.querySelectorAll('.option-group')).forEach((group) => {
    const button = group.querySelector('.option-btn:not([disabled])')
    if (button) fireEvent.click(button)
  })
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const confirm = screen.queryByText('检查拼写')
    if (!confirm) break
    fireEvent.click(confirm)
    if (screen.queryByText(/下一题|查看侦查结果/)) break
  }
}

describe('Play mastery round', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('counts the whole mastery round in the header instead of 1 / 1', () => {
    const { container } = render(
      <Play config={CONFIG} progress={masteryProgress()} onExit={vi.fn()} onFinish={vi.fn()} />
    )

    expect(container.textContent).toContain('第 1 / 2 题')
    expect(container.textContent).not.toContain('第 1 / 1 题')
    expect(container.textContent?.match(/第 1 \/ 2 题/g)).toHaveLength(1)
  })

  it('does not replay the round intro banner on every mastery question', () => {
    const { container } = render(
      <Play config={CONFIG} progress={masteryProgress()} onExit={vi.fn()} onFinish={vi.fn()} />
    )

    expect(container.querySelector('.stage-banner')).not.toBeNull()
    answerCurrent(container)
    fireEvent.click(screen.getByText('下一题'))

    expect(container.querySelector('.stage-banner')).toBeNull()
  })

  it('keeps the next label until the last mastery question', () => {
    const onFinish = vi.fn()
    const { container } = render(
      <Play config={CONFIG} progress={masteryProgress()} onExit={vi.fn()} onFinish={onFinish} />
    )

    answerCurrent(container)
    expect(screen.queryByText('查看侦查结果')).toBeNull()
    fireEvent.click(screen.getByText('下一题'))

    expect(container.textContent).toContain('第 2 / 2 题')
    answerCurrent(container)
    expect(screen.queryByText('下一题')).toBeNull()
    fireEvent.click(screen.getByText('查看侦查结果'))

    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('stays in the round when the exit confirmation is cancelled', () => {
    const onExit = vi.fn()
    const { container } = render(
      <Play config={CONFIG} progress={masteryProgress()} onExit={onExit} onFinish={vi.fn()} />
    )

    answerCurrent(container)
    fireEvent.click(screen.getByText('下一题'))

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    fireEvent.click(screen.getByLabelText('退出本局'))
    expect(confirm).toHaveBeenCalledWith('退出后本局成绩不会保存，确定离开吗？')
    expect(onExit).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    fireEvent.click(screen.getByLabelText('退出本局'))
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})
