// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GearPanel } from './GearPanel'

const LOCKED = { badges: 0, streak: 0, perfectRounds: 0, casesCleared: 0 }
const STARTER = { glasses: 'glasses_round', lens: 'lens_wood' }

afterEach(() => {
  cleanup()
})

describe('GearPanel', () => {
  it('lists every gear item and shows how to unlock the locked ones', () => {
    render(<GearPanel stats={LOCKED} equipped={STARTER} onEquip={vi.fn()} />)

    expect(screen.getAllByRole('button')).toHaveLength(6)
    expect(screen.getByText('圆框眼镜')).toBeTruthy()
    expect(screen.getByText('解锁：连签 3 天')).toBeTruthy()
    expect(screen.getByText('解锁：完美侦查 3 次')).toBeTruthy()
    expect(screen.getByText('解锁：破获 3 个案件')).toBeTruthy()
    expect(screen.getByText('解锁：集齐 10 枚徽章')).toBeTruthy()
  })

  it('marks the equipped item and keeps locked gear unclickable', async () => {
    const user = userEvent.setup()
    const onEquip = vi.fn()
    render(<GearPanel stats={LOCKED} equipped={STARTER} onEquip={onEquip} />)

    expect(screen.getAllByText('已装备')).toHaveLength(2)
    expect((screen.getByText('方框眼镜').closest('button') as HTMLButtonElement).disabled).toBe(true)

    await user.click(screen.getByText('圆框眼镜').closest('button') as HTMLButtonElement)
    expect(onEquip).not.toHaveBeenCalled()
  })

  it('shows the goals the gear is built on', () => {
    render(
      <GearPanel
        stats={{ badges: 4, streak: 2, perfectRounds: 1, casesCleared: 3 }}
        equipped={STARTER}
        onEquip={vi.fn()}
      />
    )

    expect(screen.getByText('连签 2 天 · 完美侦查 1 次 · 破获 3 个案件 · 徽章 4 枚')).toBeTruthy()
  })

  it('equips gear once its goal is reached', async () => {
    const user = userEvent.setup()
    const onEquip = vi.fn()
    render(
      <GearPanel
        stats={{ ...LOCKED, streak: 3, casesCleared: 3 }}
        equipped={STARTER}
        onEquip={onEquip}
      />
    )

    await user.click(screen.getByText('方框眼镜').closest('button') as HTMLButtonElement)
    await user.click(screen.getByText('铜柄放大镜').closest('button') as HTMLButtonElement)

    expect(onEquip).toHaveBeenNthCalledWith(1, 'glasses', 'glasses_square')
    expect(onEquip).toHaveBeenNthCalledWith(2, 'lens', 'lens_brass')
  })
})
