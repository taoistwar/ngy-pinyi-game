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
})
