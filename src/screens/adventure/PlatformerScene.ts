import Phaser from 'phaser'
import {
  PLAYER_H,
  PLAYER_W,
  gateTriggerRect,
  rectsOverlap,
  safeRespawnPoint,
  type LevelDef
} from '../../game/platform'
import {
  animateCoin,
  animateEnemy,
  animatePlayer,
  createCoin,
  createEnemy,
  createGate,
  createPlayer,
  drawBackdrop,
  drawFlag,
  drawPlatform,
  spawnFloater,
  updateFloaters,
  type Floater,
  type VisibleObject
} from './scenery'

export type PlatformerCallbacks = {
  onGateEnter: (gateId: string) => void
  onCoin: (coinId: string) => void
  onStomp: (enemyId: string) => void
  onHurt: (source: 'enemy' | 'pit') => void
  onFlag: () => void
}

export type PlatformerSceneData = {
  level: LevelDef
  cb: PlatformerCallbacks
}

const GRAVITY = 1000
const MOVE_SPEED = 210
const JUMP_VELOCITY = -430
const P_W = PLAYER_W
const P_H = PLAYER_H
const ENEMY_SPEED = 42

type Visual = Phaser.GameObjects.Container

type Enemy = {
  id: string
  ex: number
  ey: number
  w: number
  h: number
  dir: number
  stomped: boolean
  baseY: number
  phase: number
}

type Coin = {
  id: string
  x: number
  y: number
  w: number
  h: number
  taken: boolean
  rect: Visual
  baseY: number
  phase: number
}

/** Phaser 只负责渲染与帧循环；碰撞、计分、血量都走 game/platform.ts 的纯逻辑 */
export class PlatformerScene extends Phaser.Scene {
  private level!: LevelDef
  private cb!: PlatformerCallbacks

  // 玩家（手动 AABB 物理）
  private px = 0
  private py = 0
  private vx = 0
  private vy = 0
  private grounded = false
  private invulnUntil = 0
  private moveDir = 0
  private jumpHeld = false
  private frozen = false
  private facing = 1

  private playerRect!: Visual
  private lastSafe: { x: number; y: number } | null = null
  private coins: Coin[] = []
  private enemies: Enemy[] = []
  private enemyRects: Map<string, Visual> = new Map()
  private gateRects: Map<string, Phaser.GameObjects.Rectangle> = new Map()
  private gateFrames: Map<string, VisibleObject> = new Map()
  /** 门的内层 + 文字，开门时一起隐藏，避免留个残骸在画面里 */
  private gateDeco: Map<string, VisibleObject[]> = new Map()
  private gateOpen: Map<string, boolean> = new Map()
  private gateLatched: Map<string, boolean> = new Map()
  private flagRect!: { x: number; y: number; w: number; h: number }
  private floaters: Floater[] = []

  init(data: PlatformerSceneData): void {
    this.level = data.level
    this.cb = data.cb
    this.px = data.level.spawn.x
    this.py = data.level.spawn.y
    this.vx = 0
    this.vy = 0
    this.grounded = false
    this.invulnUntil = 0
    this.moveDir = 0
    this.jumpHeld = false
    this.frozen = false
    this.facing = 1
    this.coins = []
    this.enemies = []
    this.enemyRects = new Map()
    this.gateRects = new Map()
    this.gateFrames = new Map()
    this.gateDeco = new Map()
    this.gateOpen = new Map()
    this.gateLatched = new Map()
    this.floaters = []
    this.lastSafe = null
  }

  private playerAABB() {
    return { x: this.px - P_W / 2, y: this.py - P_H / 2, w: P_W, h: P_H }
  }

  create(): void {
    const w = this.level
    this.cameras.main.setBounds(0, 0, w.worldWidth, 720)

    drawBackdrop(this, w)
    this.buildPlatforms(w)
    this.buildCoins(w)
    this.buildEnemies(w)
    this.buildGates(w)
    this.buildFlag(w)
    this.buildPlayer()

    this.cameras.main.startFollow(this.playerRect, true, 0.8, 0.8)
  }

  private buildPlatforms(w: LevelDef): void {
    w.platforms.forEach((p, index) => drawPlatform(this, p, index + 1))
  }

  private buildCoins(w: LevelDef): void {
    w.coins.forEach((c, index) => {
      const rect = createCoin(this, c)
      this.coins.push({
        id: c.id,
        x: c.x,
        y: c.y,
        w: c.w,
        h: c.h,
        taken: false,
        rect,
        baseY: c.y + c.h / 2,
        phase: index * 1.3
      })
    })
  }

  private buildEnemies(w: LevelDef): void {
    w.enemies.forEach((e, index) => {
      const rect = createEnemy(this, e)
      rect.x = e.x + e.w / 2
      rect.y = e.y + e.h / 2
      this.enemies.push({
        id: e.id,
        ex: e.x,
        ey: e.y,
        w: e.w,
        h: e.h,
        dir: 1,
        stomped: false,
        baseY: e.y + e.h / 2,
        phase: index * 0.9
      })
      this.enemyRects.set(e.id, rect)
    })
  }

  private buildGates(w: LevelDef): void {
    for (const gate of w.gates) {
      const { frame, deco, sensor } = createGate(this, gate)
      this.gateRects.set(gate.id, sensor)
      this.gateFrames.set(gate.id, frame)
      this.gateDeco.set(gate.id, deco)
      this.gateOpen.set(gate.id, false)
      this.gateLatched.set(gate.id, false)
    }
  }

  private buildFlag(w: LevelDef): void {
    drawFlag(this, w.flag)
    this.flagRect = w.flag
  }

  private buildPlayer(): void {
    this.playerRect = createPlayer(this, this.px, this.py)
  }

  // ---- 更新 ----

  update(time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000
    this.updateEnemies(dt)
    this.animateProps(time)
    if (this.frozen) {
      this.syncGraphics(time)
      updateFloaters(this.floaters, time)
      return
    }
    this.stepPlayer(dt)
    this.checkCoins()
    this.checkGates()
    this.checkFlag()
    this.checkEnemyHits()
    this.syncGraphics(time)
    updateFloaters(this.floaters, time)
  }

  /** 金币浮动/旋转、小怪呼吸与朝向：纯装饰，不影响判定用的坐标 */
  private animateProps(time: number): void {
    for (const c of this.coins) {
      if (!c.taken) animateCoin(c.rect, c.baseY, time, c.phase)
    }
    for (const e of this.enemies) {
      if (e.stomped) continue
      const visual = this.enemyRects.get(e.id)
      if (visual) animateEnemy(visual, e.baseY, time, e.phase, e.dir)
    }
  }

  private stepPlayer(dt: number): void {
    if (this.jumpHeld && this.grounded) {
      this.vy = JUMP_VELOCITY
      this.grounded = false
      this.jumpHeld = false
    }
    this.vy += GRAVITY * dt
    this.vx = this.moveDir * MOVE_SPEED

    // X 轴移动 + 平台碰撞
    this.px += this.vx * dt
    for (const p of this.level.platforms) {
      const a = this.playerAABB()
      if (a.x < p.x + p.w && a.x + a.w > p.x && a.y < p.y + p.h && a.y + a.h > p.y) {
        if (this.vx > 0) this.px = p.x - P_W / 2
        else if (this.vx < 0) this.px = p.x + p.w + P_W / 2
      }
    }

    // Y 轴移动 + 平台碰撞（落地）
    this.py += this.vy * dt
    this.grounded = false
    for (const p of this.level.platforms) {
      const a = this.playerAABB()
      if (a.x < p.x + p.w && a.x + a.w > p.x && a.y < p.y + p.h && a.y + a.h > p.y) {
        if (this.vy > 0) {
          this.py = p.y - P_H / 2
          this.vy = 0
          this.grounded = true
          this.lastSafe = { x: this.px, y: this.py }
        } else if (this.vy < 0) {
          this.py = p.y + p.h + P_H / 2
          this.vy = 0
        }
      }
    }

    // 掉进缺口：只上报扣血，重生由 React 侧决定（血尽时不能把画面再解冻）
    if (this.py > this.level.killY) {
      this.cb.onHurt('pit')
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (e.stomped) continue
      e.ex += e.dir * ENEMY_SPEED * dt
      const def = this.level.enemies.find((d) => d.id === e.id)
      if (!def) continue
      if (e.ex < def.minX) {
        e.ex = def.minX
        e.dir = 1
      } else if (e.ex + e.w > def.maxX) {
        e.ex = def.maxX - e.w
        e.dir = -1
      }
      const rect = this.enemyRects.get(e.id)
      // 只改 x；y 由 animateProps 里的呼吸动效负责，避免两处互相覆盖
      if (rect) rect.x = e.ex + e.w / 2
    }
  }

  private checkCoins(): void {
    const a = this.playerAABB()
    for (const c of this.coins) {
      if (c.taken) continue
      if (rectsOverlap(a, c)) {
        c.taken = true
        c.rect.setVisible(false)
        this.floaters.push(spawnFloater(this, c.x + c.w / 2, c.y, '+5'))
        this.cb.onCoin(c.id)
      }
    }
  }

  private checkGates(): void {
    const a = this.playerAABB()
    for (const id of this.gateRects.keys()) {
      if (this.gateOpen.get(id) || this.gateLatched.get(id)) continue
      const def = this.level.gates.find((g) => g.id === id)
      if (!def) continue
      // 用向上延伸的判定区：走路钻进门、跳着穿过门都算进门
      if (rectsOverlap(a, gateTriggerRect(def))) {
        this.gateLatched.set(id, true)
        this.cb.onGateEnter(id)
        return
      }
    }
  }

  private checkFlag(): void {
    const a = this.playerAABB()
    if (rectsOverlap(a, this.flagRect)) {
      this.cb.onFlag()
    }
  }

  private checkEnemyHits(): void {
    const a = this.playerAABB()
    for (const e of this.enemies) {
      if (e.stomped) continue
      const enemyBox = { x: e.ex, y: e.ey, w: e.w, h: e.h }
      if (!rectsOverlap(a, enemyBox)) continue

      const playerBottom = this.py + P_H / 2
      const enemyTop = e.ey
      if (this.vy > 0 && playerBottom <= enemyTop + 8) {
        // 踩到怪头
        e.stomped = true
        this.enemyRects.get(e.id)?.setVisible(false)
        this.floaters.push(spawnFloater(this, e.ex + e.w / 2, e.ey - 6, '★'))
        this.vy = JUMP_VELOCITY * 0.8
        this.cb.onStomp(e.id)
      } else if (this.time.now > this.invulnUntil) {
        this.cb.onHurt('enemy')
        this.invulnUntil = this.time.now + 900
      }
    }
  }

  private syncGraphics(time: number): void {
    animatePlayer(this.playerRect, this.px, this.py, time, this.moveDir, this.grounded, this.facing)
  }

  // ---- React 调用的公开方法 ----

  setMove(dir: -1 | 0 | 1): void {
    this.moveDir = dir
    if (dir !== 0) this.facing = dir
  }

  setJump(held: boolean): void {
    this.jumpHeld = held
  }

  /** 掉坑后回到最后站稳的平台（从边缘往里收一点），并清掉方向，避免连续踩空 */
  respawnToSafe(): void {
    const point = safeRespawnPoint(this.level, this.lastSafe)
    this.px = point.x
    this.py = point.y
    this.lastSafe = point
    this.vx = 0
    this.vy = 0
    this.moveDir = 0
    this.grounded = false
    this.gateLatched.clear()
    this.frozen = false
  }

  /** 答题正确后打开门：外框、内层、文字、判定区一起隐藏 */
  openGate(id: string): void {
    this.gateOpen.set(id, true)
    this.gateRects.get(id)?.setVisible(false)
    this.gateFrames.get(id)?.setVisible(false)
    for (const part of this.gateDeco.get(id) ?? []) {
      part.setVisible(false)
    }
    const def = this.level.gates.find((g) => g.id === id)
    if (def) this.floaters.push(spawnFloater(this, def.x + def.w / 2, def.y - 70, '开门！', '#9ff0c0'))
    this.gateLatched.set(id, false)
    this.frozen = false
  }

  /** 答题错误、扣血后继续停留在门处 */
  holdAtGate(): void {
    this.frozen = true
  }

  /** 通关 / 失败后冻结画面 */
  freeze(): void {
    this.frozen = true
  }
}
