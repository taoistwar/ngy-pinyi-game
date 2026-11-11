// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TONE_LEVEL } from '../../game/platform'
import { emptyProgress, type Progress } from '../../game/progress'
import { Adventure } from './Adventure'
import type { PlatformerCallbacks } from './PlatformerScene'

vi.mock('../../game/audio', () => ({
  unlockAudio: vi.fn(),
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playFanfare: vi.fn()
}))

// Phaser 在 jsdom 里无法真正创建 WebGL 上下文，这里替身只保留本组件依赖的行为：
// 构造时记录 config，并按 Phaser 的顺序在 boot 结束后回调 postBoot。
type SceneStub = {
  setMove: ReturnType<typeof vi.fn>
  setJump: ReturnType<typeof vi.fn>
  respawnToSafe: ReturnType<typeof vi.fn>
  openGate: ReturnType<typeof vi.fn>
  holdAtGate: ReturnType<typeof vi.fn>
  freeze: ReturnType<typeof vi.fn>
}

function createSceneStub(): SceneStub {
  return {
    setMove: vi.fn(),
    setJump: vi.fn(),
    respawnToSafe: vi.fn(),
    openGate: vi.fn(),
    holdAtGate: vi.fn(),
    freeze: vi.fn()
  }
}

vi.mock('phaser', () => {
  class Scene {}

  class Game {
    static last: Game | null = null
    static lastScene: unknown = null
    static fail = false

    config: { callbacks?: { postBoot?: (game: Game) => void } }
    scene: {
      add: ReturnType<typeof vi.fn>
      getScene: ReturnType<typeof vi.fn>
      start: ReturnType<typeof vi.fn>
    }
    destroy = vi.fn()

    constructor(config: { callbacks?: { postBoot?: (game: Game) => void } }) {
      if (Game.fail) throw new Error('WebGL unavailable')
      this.config = config
      this.scene = {
        add: vi.fn(() => {
          const stub = createSceneStub()
          Game.lastScene = stub
          return stub
        }),
        getScene: vi.fn(() => ({ key: 'platformer' })),
        start: vi.fn()
      }
      Game.last = this
      config.callbacks?.postBoot?.(this)
    }
  }

  return {
    default: {
      AUTO: 0,
      Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
      Game,
      Scene
    }
  }
})

const PhaserMock = (await import('phaser')).default as unknown as {
  Game: {
    last: { scene: { add: ReturnType<typeof vi.fn> }; destroy: ReturnType<typeof vi.fn> } | null
    lastScene: SceneStub | null
    fail: boolean
  }
}

const CONFIG = { mode: 1 as const, count: 3, filter: 'all' as const }
const PROGRESS: Progress = emptyProgress()

/** 画布启动要动态 import Phaser + 场景 + 绘制层，全量并行时 1s 默认超时会偶发抖动 */
const waitForBoot = (assertion: () => void) => waitFor(assertion, { timeout: 3000 })

function renderAdventure() {
  const onExit = vi.fn()
  const onFinish = vi.fn()
  return { onExit, onFinish, ...render(<Adventure config={CONFIG} progress={PROGRESS} onExit={onExit} onFinish={onFinish} />) }
}

/** 等画布启动完成，取出场景回调与场景替身，用来模拟碰撞事件 */
async function bootScene() {
  const view = renderAdventure()
  await waitForBoot(() => expect(PhaserMock.Game.last).not.toBeNull())
  const add = PhaserMock.Game.last!.scene.add
  const data = add.mock.calls[0][3] as { cb: PlatformerCallbacks; level: typeof TONE_LEVEL }
  return { ...view, cb: data.cb, scene: PhaserMock.Game.lastScene as SceneStub }
}

beforeEach(() => {
  PhaserMock.Game.last = null
  PhaserMock.Game.lastScene = null
  PhaserMock.Game.fail = false
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Adventure', () => {
  it('hands the level data to the scene so PlatformerScene.init can read spawn', async () => {
    renderAdventure()

    await waitForBoot(() => expect(screen.queryByText('加载闯关画布…')).toBeNull())

    const game = PhaserMock.Game.last
    expect(game).not.toBeNull()
    expect(game?.scene.add).toHaveBeenCalledTimes(1)

    const [key, sceneClass, autoStart, data] = game!.scene.add.mock.calls[0] as [
      string,
      unknown,
      boolean,
      { level: typeof TONE_LEVEL; cb: Record<string, unknown> }
    ]
    expect(key).toBe('platformer')
    expect(typeof sceneClass).toBe('function')
    expect(autoStart).toBe(true)
    expect(data.level).toBe(TONE_LEVEL)
    expect(data.level.spawn).toEqual({ x: 60, y: 600 })
    expect(Object.keys(data.cb).sort()).toEqual(['onCoin', 'onFlag', 'onGateEnter', 'onHurt', 'onStomp'])
  })

  it('shows a failure hint and can retry when Phaser cannot boot', async () => {
    PhaserMock.Game.fail = true
    const user = userEvent.setup()
    renderAdventure()

    const retry = await screen.findByRole('button', { name: '重新加载' })
    expect(screen.queryByText('加载闯关画布…')).toBeNull()

    PhaserMock.Game.fail = false
    await user.click(retry)

    await waitForBoot(() => expect(screen.queryByRole('button', { name: '重新加载' })).toBeNull())
    expect(PhaserMock.Game.last?.scene.add).toHaveBeenCalledTimes(1)
  })

  it('destroys the Phaser game when the screen unmounts', async () => {
    const view = renderAdventure()
    await waitForBoot(() => expect(PhaserMock.Game.last).not.toBeNull())
    const game = PhaserMock.Game.last as unknown as { destroy: ReturnType<typeof vi.fn> }

    view.unmount()

    expect(game.destroy).toHaveBeenCalled()
  })

  it('opens all three gates and finishes the round at the flag', async () => {
    const user = userEvent.setup()
    const { cb, scene, onFinish } = await bootScene()

    const order: Array<[string, 1 | 2 | 3 | 4]> = [
      ['g1', 2],
      ['g2', 4],
      ['g3', 1]
    ]
    for (const [gateId, tone] of order) {
      act(() => cb.onGateEnter(gateId))
      await user.click(screen.getByRole('button', { name: `第${tone}声` }))
    }

    expect(scene.openGate.mock.calls.map((c) => c[0])).toEqual(['g1', 'g2', 'g3'])
    expect(onFinish).not.toHaveBeenCalled()

    act(() => cb.onFlag())

    expect(onFinish).toHaveBeenCalledTimes(1)
    const summary = onFinish.mock.calls[0][0] as {
      results: Array<{ correct: boolean }>
      attempts: unknown[]
      score: number
    }
    expect(summary.results).toHaveLength(3)
    expect(summary.results.every((r) => r.correct)).toBe(true)
    expect(summary.attempts).toHaveLength(3)
    expect(summary.score).toBeGreaterThan(0)
    expect(screen.getByText('冲过终点，闯关成功！')).toBeTruthy()
    expect(scene.freeze).toHaveBeenCalled()
  })

  it('ends the round after the pits drain all three hearts', async () => {
    const { cb, scene, onFinish } = await bootScene()

    act(() => cb.onHurt('pit'))
    act(() => cb.onHurt('pit'))

    expect(scene.respawnToSafe).toHaveBeenCalledTimes(2)
    expect(scene.freeze).not.toHaveBeenCalled()
    expect(onFinish).not.toHaveBeenCalled()
    expect(screen.getByLabelText('血量')).toBeTruthy()

    act(() => cb.onHurt('pit'))

    expect(onFinish).toHaveBeenCalledTimes(1)
    const summary = onFinish.mock.calls[0][0] as { score: number; results: Array<{ correct: boolean }> }
    expect(summary.score).toBe(0)
    expect(summary.results.every((r) => r.correct)).toBe(false)
    expect(scene.freeze).toHaveBeenCalled()
    expect(scene.respawnToSafe).toHaveBeenCalledTimes(2)
    expect(screen.getByText('血量耗尽，挑战失败')).toBeTruthy()
  })
})
