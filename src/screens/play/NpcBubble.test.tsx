// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import type { NpcReply } from '../../game/npc'
import { NpcBubble } from './NpcBubble'

vi.mock('../../game/audio', () => ({
  speakNpc: vi.fn()
}))

import { speakNpc } from '../../game/audio'

function reply(line: string): NpcReply {
  return { emotion: 'think', line, hintLevel: 1, highlight: 'replay_button' }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('NpcBubble voice', () => {
  it('reads a new reply once after a short delay', () => {
    const { rerender } = render(<NpcBubble reply={reply('好耳朵！')} />)

    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(speakNpc).toHaveBeenCalledTimes(1)
    expect(speakNpc).toHaveBeenCalledWith('好耳朵！')

    rerender(<NpcBubble reply={reply('好耳朵！')} />)
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(speakNpc).toHaveBeenCalledTimes(1)
  })

  it('lets a later remote line replace the pending local one', () => {
    const { rerender } = render(<NpcBubble reply={reply('本地提示')} />)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    rerender(<NpcBubble reply={reply('远程提示')} />)
    act(() => {
      vi.advanceTimersByTime(400)
    })

    expect(speakNpc).toHaveBeenCalledTimes(1)
    expect(speakNpc).toHaveBeenCalledWith('远程提示')
  })

  it('does not read fallback text before any reply', () => {
    render(<NpcBubble reply={null} fallback="先听一遍，再选最像的那条调型。" />)

    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(speakNpc).not.toHaveBeenCalled()
  })
})
