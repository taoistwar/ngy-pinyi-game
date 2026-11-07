// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CASE_BY_ID } from '../game/cases'
import { storyFor } from '../game/case-stories'
import { CaseClosing } from './CaseClosing'

vi.mock('../game/audio', () => ({
  playFanfare: vi.fn(),
  playSuccess: vi.fn(),
  playError: vi.fn()
}))

const story = storyFor('case1')!
const case1 = CASE_BY_ID.get('case1')!

function closing(cluesFound = 2) {
  return render(
    <CaseClosing
      code={case1.code}
      title={case1.title}
      story={story}
      cluesFound={cluesFound}
    />
  )
}

function suspect(name: string) {
  return screen.getByRole('button', { name: new RegExp(name) })
}

afterEach(() => {
  cleanup()
})

describe('CaseClosing', () => {
  it('shows collected clue cards and hides the rest', () => {
    const { container } = closing(2)

    const cards = container.querySelectorAll('.clue-card')
    expect(cards).toHaveLength(4)
    expect(cards[0].textContent).toContain(story.clues[0])
    expect(cards[1].textContent).toContain(story.clues[1])
    expect(container.querySelectorAll('.clue-card.is-found')).toHaveLength(2)
    expect(container.querySelectorAll('.clue-card.is-missing')).toHaveLength(2)
    expect(screen.getAllByText('线索未找到')).toHaveLength(2)
  })

  it('closes the case when the culprit is named', () => {
    closing(2)
    fireEvent.click(suspect('花猫花花'))

    expect(screen.getByText('案件告破！')).toBeTruthy()
    expect(screen.getByText(new RegExp(story.solved.slice(0, 8)))).toBeTruthy()
    expect(screen.queryByText(new RegExp(story.perfect.slice(0, 8)))).toBeNull()
  })

  it('rewards a full clue set with the perfect ending', () => {
    closing(story.clues.length)
    fireEvent.click(suspect('花猫花花'))

    expect(screen.getByText(new RegExp(story.perfect.slice(0, 8)))).toBeTruthy()
  })

  it('lets the detective try again after naming the wrong suspect', () => {
    const { container } = closing(2)
    fireEvent.click(suspect('白兔跳跳'))

    expect(screen.queryByText('案件告破！')).toBeNull()
    expect(container.querySelector('.suspect-card.is-cleared')).toBeTruthy()

    fireEvent.click(suspect('花猫花花'))
    expect(screen.getByText('案件告破！')).toBeTruthy()
  })
})
