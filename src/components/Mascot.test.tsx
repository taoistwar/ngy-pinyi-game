// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Mascot } from './Mascot'

afterEach(() => {
  cleanup()
})

describe('Mascot', () => {
  it('renders without a hat by default', () => {
    const { container } = render(<Mascot />)
    expect(container.querySelector('[data-hat]')).toBeNull()
  })

  it('renders the requested hat style', () => {
    const { container } = render(<Mascot hat="crown" />)
    expect(container.querySelector('[data-hat="crown"]')).toBeTruthy()
  })

  it('renders the equipped gear look', () => {
    const { container } = render(<Mascot glasses="gold" lens="brass" />)
    expect(container.querySelector('[data-glasses="gold"]')).toBeTruthy()
    expect(container.querySelector('[data-lens="brass"]')).toBeTruthy()
  })

  it('falls back to the starter gear for unknown looks', () => {
    const { container } = render(<Mascot />)
    expect(container.querySelector('[data-glasses="round"]')).toBeTruthy()
    expect(container.querySelector('[data-lens="wood"]')).toBeTruthy()

    const ghost = render(<Mascot glasses="ghost" lens="ghost" />)
    expect(ghost.container.querySelector('[data-glasses="round"]')).toBeTruthy()
    expect(ghost.container.querySelector('[data-lens="wood"]')).toBeTruthy()
  })
})
