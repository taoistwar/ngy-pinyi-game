import { useEffect, useRef, useState } from 'react'
import type { RoundConfig } from '../../game/adaptive'
import {
  COIN_POINTS,
  PLATFORM_MAX_HP,
  TONE_LEVEL,
  collectCoin,
  createPlatformRun,
  enterGate,
  gateToneQuestion,
  hurt,
  platformSummary,
  reachFlag,
  resolveGate,
  stompEnemy,
  type PlatformPhase,
  type PlatformRun
} from '../../game/platform'
import { playError, playFanfare, playSyllable, playSuccess, unlockAudio } from '../../game/audio'
import { rulesFor, type Difficulty } from '../../game/difficulty'
import { markTone, type Tone } from '../../game/tone'
import type { Progress } from '../../game/progress'
import type { RoundSummary } from '../../game/round'

/** React 侧只依赖这些公开方法，避免把 Phaser 类型拉进组件 */
type PhaserSceneLike = {
  setMove: (dir: -1 | 0 | 1) => void
  setJump: (held: boolean) => void
  respawnToSafe: () => void
  openGate: (id: string) => void
  holdAtGate: () => void
  freeze: () => void
}

type BootStatus = 'loading' | 'ready' | 'error'

type Props = {
  config: RoundConfig
  progress: Progress
  onExit: () => void
  onFinish: (summary: RoundSummary) => void
}

export function Adventure({ config, progress, onExit, onFinish }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const runRef = useRef<PlatformRun>(createPlatformRun(TONE_LEVEL))
  const sceneRef = useRef<PhaserSceneLike | null>(null)
  const finishedRef = useRef(false)
  const leftHeld = useRef(false)
  const rightHeld = useRef(false)

  const [status, setStatus] = useState<BootStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<PlatformPhase>('playing')
  const [hp, setHp] = useState(PLATFORM_MAX_HP)
  const [coins, setCoins] = useState(0)
  const [activeGate, setActiveGate] = useState<string | null>(null)

  const rules = rulesFor(config.difficulty as Difficulty)

  // 领域状态同步的 UI 更新
  function syncRun(next: PlatformRun, p?: PlatformPhase) {
    runRef.current = next
    setHp(next.hp)
    if (p) setPhase(p)
  }

  // 场景回调
  const onCoin = (id: string) => {
    const next = collectCoin(runRef.current, id)
    runRef.current = next
    setCoins(next.coinsCollected.length)
  }

  const onStomp = (id: string) => {
    runRef.current = stompEnemy(runRef.current, id).run
    playSuccess()
  }

  const onHurt = (source: 'enemy' | 'pit') => {
    const run = runRef.current
    if (run.phase === 'lost' || run.phase === 'won') return
    const next = hurt(run, source)
    if (next.phase === 'lost') {
      syncRun(next, 'lost')
      finishedRef.current = true
      sceneRef.current?.freeze()
      onFinish(platformSummary(next, config))
      return
    }
    syncRun(next)
    playError()
    if (source === 'pit') {
      sceneRef.current?.respawnToSafe()
    }
    // enemy：留在原地，场景内已设 0.9s 无敌帧并弹跳脱离，无需传送
  }

  const onGateEnter = (id: string) => {
    const run = runRef.current
    if (run.phase !== 'playing') return
    const next = enterGate(run, id)
    syncRun(next, 'gate')
    setActiveGate(id)
    const gate = TONE_LEVEL.gates.find((g) => g.id === id)
    if (gate) void playSyllable(gateToneQuestion(gate).target, rules.speechRate)
    sceneRef.current?.holdAtGate()
  }

  const onFlag = () => {
    const run = runRef.current
    if (run.phase === 'lost' || run.phase === 'won') return
    const next = reachFlag(run, TONE_LEVEL)
    if (next.phase === 'won') {
      syncRun(next, 'won')
      finishedRef.current = true
      sceneRef.current?.freeze()
      playFanfare()
      onFinish(platformSummary(next, config))
    }
  }

  function handleAnswer(tone: Tone) {
    const run = runRef.current
    if (run.phase !== 'gate' || !run.activeGateId) return
    const next = resolveGate(run, TONE_LEVEL, run.activeGateId, tone)

    if (next.phase === 'lost') {
      syncRun(next, 'lost')
      finishedRef.current = true
      playError()
      sceneRef.current?.freeze()
      onFinish(platformSummary(next, config))
    } else if (next.phase === 'playing') {
      syncRun(next, 'playing')
      playSuccess()
      sceneRef.current?.openGate(run.activeGateId!)
      setActiveGate(null)
    } else {
      // 仍停在门处（答错但还有血）
      syncRun(next, 'gate')
      playError()
      sceneRef.current?.holdAtGate()
    }
  }

  function applyMove() {
    const dir = rightHeld.current ? 1 : leftHeld.current ? -1 : 0
    sceneRef.current?.setMove(dir as -1 | 0 | 1)
  }

  function setJump(held: boolean) {
    sceneRef.current?.setJump(held)
  }

  // 键盘控制（桌面）
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          leftHeld.current = true
          applyMove()
          e.preventDefault()
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          rightHeld.current = true
          applyMove()
          e.preventDefault()
          break
        case ' ':
        case 'ArrowUp':
        case 'w':
        case 'W':
          setJump(true)
          e.preventDefault()
          break
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          leftHeld.current = false
          applyMove()
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          rightHeld.current = false
          applyMove()
          break
        case ' ':
        case 'ArrowUp':
        case 'w':
        case 'W':
          setJump(false)
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 启动 Phaser
  useEffect(() => {
    unlockAudio()
    let cancelled = false
    let game: { destroy: (removeCanvas: boolean) => void } | null = null

    async function boot() {
      try {
        const Phaser = (await import('phaser')).default
        const { PlatformerScene: Scene } = await import('./PlatformerScene')
        if (cancelled || !containerRef.current) return

        const instance = new Phaser.Game({
          type: Phaser.AUTO,
          parent: containerRef.current,
          width: 400,
          height: 520,
          backgroundColor: '#0e1118',
          scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
          callbacks: {
            // Phaser 构造时只是把场景排进队列，真正建场景发生在 boot 结束之后。
            // 必须等 postBoot 再带 data 挂场景，否则 PlatformerScene.init 拿不到 level 会直接抛错。
            postBoot: (bootedGame) => {
              if (cancelled) return
              const scene = bootedGame.scene.add('platformer', Scene as never, true, {
                level: TONE_LEVEL,
                cb: { onGateEnter, onCoin, onStomp, onHurt, onFlag }
              })
              sceneRef.current = scene as unknown as PhaserSceneLike
              setStatus('ready')
            }
          }
        })
        game = instance
        if (cancelled) {
          instance.destroy(true)
          game = null
        }
      } catch (error) {
        console.error('[adventure] 闯关画布启动失败', error)
        if (!cancelled) setStatus('error')
      }
    }
    void boot()

    return () => {
      cancelled = true
      if (game) game.destroy(true)
      game = null
      sceneRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  function retryBoot() {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }

  const currentGate = activeGate ? TONE_LEVEL.gates.find((g) => g.id === activeGate) : null

  return (
    <div className="screen adventure-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onExit} aria-label="返回首页">
          ←
        </button>
        <div className="play-progress">
          <div className="meta">
            <span>声调冒险</span>
            <span>跳跃踩怪 · 收集开门 · 横版平台</span>
          </div>
        </div>
      </header>

      <div className="adv-hud">
        <span className="adv-hud-item" aria-label="血量">
          {'♥'.repeat(hp)}
          {'♡'.repeat(Math.max(0, PLATFORM_MAX_HP - hp))}
        </span>
        <span className="adv-hud-item">
          金币 {coins}（{coins * COIN_POINTS} 分）
        </span>
      </div>

      <div className={`adventure-canvas ${status === 'ready' ? 'is-ready' : ''}`} ref={containerRef}>
        {status === 'loading' && <p className="adventure-loading">加载闯关画布…</p>}

        {status === 'error' && (
          <div className="adventure-error">
            <p className="adventure-error-title">闯关画布没能启动</p>
            <p className="adventure-error-hint">浏览器可能不支持 WebGL，或资源加载被拦截。</p>
            <button className="adv-gate-play" onClick={retryBoot}>
              重新加载
            </button>
          </div>
        )}

        {phase === 'gate' && currentGate && (
          <div className="adv-gate-overlay">
            <p className="adv-gate-q">
              听 <strong>{markTone(currentGate.base, 0)}</strong> 是哪一声？
            </p>
            <button
              className="adv-gate-play"
              onClick={() => void playSyllable(gateToneQuestion(currentGate).target, rules.speechRate)}
            >
              再听一遍
            </button>
            <div className="tone-grid">
              {([1, 2, 3, 4] as const).map((tone) => (
                <button
                  key={tone}
                  className={`tone-card tone-${tone}`}
                  onClick={() => handleAnswer(tone)}
                >
                  <span className="tone-num">第{tone}声</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {finishedRef.current && (
          <div className={`adventure-banner is-${phase === 'won' ? 'won' : 'lost'}`}>
            <span>{phase === 'won' ? '冲过终点，闯关成功！' : '血量耗尽，挑战失败'}</span>
          </div>
        )}
      </div>

      <div className="adv-controls">
        <div className="adv-ctrl-group">
          <button
            className="adv-btn"
            aria-label="向左"
            onPointerDown={() => {
              leftHeld.current = true
              applyMove()
            }}
            onPointerUp={() => {
              leftHeld.current = false
              applyMove()
            }}
            onPointerLeave={() => {
              leftHeld.current = false
              applyMove()
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            ◀
          </button>
          <button
            className="adv-btn"
            aria-label="向右"
            onPointerDown={() => {
              rightHeld.current = true
              applyMove()
            }}
            onPointerUp={() => {
              rightHeld.current = false
              applyMove()
            }}
            onPointerLeave={() => {
              rightHeld.current = false
              applyMove()
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            ▶
          </button>
        </div>
        <span className="adv-ctrl-hint">←→ 移动 · 空格 跳（或用按钮）</span>
        <button
          className="adv-btn adv-btn-jump"
          aria-label="跳跃"
          onPointerDown={() => setJump(true)}
          onPointerUp={() => setJump(false)}
          onPointerLeave={() => setJump(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          跳
        </button>
      </div>
    </div>
  )
}
