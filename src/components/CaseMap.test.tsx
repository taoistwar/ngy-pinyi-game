// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CASE_BY_ID } from '../game/cases'
import { storyFor } from '../game/case-stories'
import { CaseMap } from './CaseMap'

afterEach(() => {
  cleanup()
})

describe('CaseMap', () => {
  it('puts a scene sticker on every unlocked case and keeps silhouettes on locked ones', () => {
    const { container } = render(<CaseMap stars={{ case1: 2 }} onStart={vi.fn()} />)

    const card1 = screen.getByRole('button', { name: '案件 1 单韵母与四声' })
    const card2 = screen.getByRole('button', { name: '案件 2 声母第一组' })
    const card3 = screen.getByRole('button', { name: '案件 3 声母第二组（未解锁）' })

    expect(card1.textContent).toContain(storyFor('case1')!.emoji)
    expect(card2.textContent).toContain(storyFor('case2')!.emoji)
    expect(card3.textContent).not.toContain(storyFor('case3')!.emoji)
    expect(container.querySelectorAll('.case-card-emoji')).toHaveLength(2)
    expect(container.querySelectorAll('.case-silhouette')).toHaveLength(7)
  })

  it('starts an unlocked case with its definition', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(<CaseMap stars={{}} onStart={onStart} />)

    await user.click(screen.getByRole('button', { name: '案件 1 单韵母与四声' }))

    expect(onStart).toHaveBeenCalledTimes(1)
    expect(onStart).toHaveBeenCalledWith(CASE_BY_ID.get('case1'))
  })

  it('keeps locked cases disabled and sticker-free', () => {
    const { container } = render(<CaseMap stars={{}} onStart={vi.fn()} />)

    expect(
      screen.getByRole('button', { name: '案件 2 声母第一组（未解锁）' })
    ).toHaveProperty('disabled', true)
    expect(container.querySelectorAll('.case-card-emoji')).toHaveLength(1)
    expect(container.querySelectorAll('.case-silhouette')).toHaveLength(8)
  })
})