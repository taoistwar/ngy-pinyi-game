// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ListenZone } from './ListenZone'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ListenZone', () => {
  it('lights up while the clip plays and settles back afterwards', () => {
    vi.useFakeTimers()
    const onPlay = vi.fn()
    const { container } = render(<ListenZone onPlay={onPlay} onSlow={vi.fn()} />)
    const wrap = container.querySelector('.listen-wrap')
    expect(wrap).toBeTruthy()
    expect(wrap!.className).not.toContain('is-playing')

    fireEvent.click(screen.getByRole('button', { name: '播放声音' }))

    expect(onPlay).toHaveBeenCalledTimes(1)
    expect(wrap!.className).toContain('is-playing')

    act(() => {
      vi.advanceTimersByTime(1200)
    })

    expect(wrap!.className).not.toContain('is-playing')
  })

  it('shows the slow replay button and does not light up when disabled', () => {
    vi.useFakeTimers()
    const onPlay = vi.fn()
    const { container } = render(<ListenZone onPlay={onPlay} onSlow={vi.fn()} disabled />)
    const wrap = container.querySelector('.listen-wrap')

    fireEvent.click(screen.getByRole('button', { name: '播放声音' }))

    expect(onPlay).not.toHaveBeenCalled()
    expect(wrap!.className).not.toContain('is-playing')
    expect(screen.getByRole('button', { name: '慢速播放' }).hasAttribute('disabled')).toBe(true)
  })

  it('keeps the caller supplied label as the accessible name', () => {
    render(<ListenZone onPlay={vi.fn()} onSlow={vi.fn()} label="播放词语" />)
    expect(screen.getByRole('button', { name: '播放词语' })).toBeTruthy()
  })
})
