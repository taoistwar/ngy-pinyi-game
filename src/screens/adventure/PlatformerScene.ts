import Phaser from 'phaser'
import {
  PLAYER_H,
  PLAYER_W,
  gateTriggerRect,
  rectsOverlap,
  safeRespawnPoint,
  type LevelDef
} from '../../game/platform'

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

type Enemy = {
  id: string
  ex: number
  ey: number
  w: number
  h: number
  dir: number
  stomped: boolean
}

type Coin = {
  id: string
  x: number
  y: number
  w: number
  h: number
  taken: boolean
  rect: Phaser.GameObjects.Rectangle
}

export class PlatformerScene extends Phaser.Scene {
  private level!: LevelDef
  private cb!: PlatformerCallbacks

  // 玩家（手动 AABB 物理，Phaser 只渲染）
  private px = 0
  private py = 0
  private vx = 0
  private vy = 0
  private grounded = false
  private invulnUntil = 0
  private moveDir = 0
  private jumpHeld = false
  private frozen = false

  private playerRect!: Phaser.GameObjects.Rectangle
  private lastSafe: { x: number; y: number } | null = null
  private coins: Coin[] = []
  private enemies: Enemy[] = []
  private enemyRects: Map<string, Phaser.GameObjects.Rectangle> = new Map()
  private gateRects: Map<string, Phaser.GameObjects.Rectangle> = new Map()
  private gateFrames: Map<string, Phaser.GameObjects.Rectangle> = new Map()
  /** 门的内层 + 文字，开门时一起隐藏，避免留个残骸在画面里 */
  private gateDeco: Map<string, Array<Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text>> = new Map()
  private gateOpen: Map<string, boolean> = new Map()
  private gateLatched: Map<string, boolean> = new Map()
  private flagRect!: { x: number; y: number; w: number; h: number }
  private coinText!: Phaser.GameObjects.Text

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
    this.coins = []
    this.enemies = []
    this.enemyRects = new Map()
    this.gateRects = new Map()
    this.gateFrames = new Map()
    this.gateDeco = new Map()
    this.gateOpen = new Map()
    this.gateLatched = new Map()
    this.lastSafe = null
  }

  private playerAABB() {
    return { x: this.px - P_W / 2, y: this.py - P_H / 2, w: P_W, h: P_H }
  }

  create(): void {
    const w = this.level
    this.cameras.main.setBounds(0, 0, w.worldWidth, 720)

    this.drawBackdrop()
    this.buildPlatforms(w)
    this.buildCoins(w)
    this.buildEnemies(w)
    this.buildGates(w)
    this.buildFlag(w)
    this.buildPlayer()
    this.hud()

    this.cameras.main.startFollow(this.playerRect, true, 0.8, 0.8)
  }

  private drawBackdrop(): void {
    const g = this.add.graphics()
    g.fillStyle(0x0e1118, 1)
    g.fillRect(0, 0, this.level.worldWidth, 720)
    g.fillStyle(0x1a2030, 1)
    for (let x = 0; x < this.level.worldWidth; x += 240) {
      g.fillTriangle(x, 480, x + 120, 300, x + 240, 480)
    }
    g.lineStyle(3, 0x2a3346, 1)
    g.lineBetween(0, 642, this.level.worldWidth, 642)
  }

  private buildPlatforms(w: LevelDef): void {
    for (const p of w.platforms) {
      this.add.rectangle(p.x + p.w / 2, p.y + p.h / 2, p.w, p.h, 0x3e4a63, 1).setDepth(5)
      this.add.rectangle(p.x + p.w / 2, p.y, p.w, 6, 0x5fd39a, 1).setDepth(6)
    }
  }

  private buildCoins(w: LevelDef): void {
    for (const c of w.coins) {
      const rect = this.add
        .rectangle(c.x + c.w / 2, c.y + c.h / 2, c.w, c.h, 0xffd24c, 1)
        .setDepth(7)
        .setStrokeStyle(2, 0xc98a2a)
      this.coins.push({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, taken: false, rect })
    }
  }

  private buildEnemies(w: LevelDef): void {
    for (const e of w.enemies) {
      const rect = this.add
        .rectangle(e.x + e.w / 2, e.y + e.h / 2, e.w, e.h, 0xd9534f, 1)
        .setDepth(7)
        .setStrokeStyle(2, 0x8b2c2a)
      this.enemies.push({ id: e.id, ex: e.x, ey: e.y, w: e.w, h: e.h, dir: 1, stomped: false })
      this.enemyRects.set(e.id, rect)
    }
  }

  private buildGates(w: LevelDef): void {
    for (const gate of w.gates) {
      const cx = gate.x + gate.w / 2
      const cy = gate.y + gate.h / 2
      const frame = this.add
        .rectangle(cx, cy, gate.w, gate.h, 0x8a93a6, 1)
        .setDepth(7)
        .setStrokeStyle(2, 0xb8c0d0)
      const inner = this.add.rectangle(cx, cy, gate.w - 14, gate.h - 14, 0x151a26, 1).setDepth(8)
      const label = this.add
        .text(cx, gate.y - 20, '听音开门', { fontFamily: 'sans-serif', fontSize: '13px', color: '#aab' })
        .setOrigin(0.5)
        .setDepth(9)
      const sensor = this.add.rectangle(cx, cy, gate.w, gate.h, 0x000000, 0)
      this.gateRects.set(gate.id, sensor)
      this.gateFrames.set(gate.id, frame)
      this.gateDeco.set(gate.id, [inner, label])
      this.gateOpen.set(gate.id, false)
      this.gateLatched.set(gate.id, false)
    }
  }

  private buildFlag(w: LevelDef): void {
    const f = w.flag
    this.add.rectangle(f.x + 6, f.y + f.h / 2, 6, f.h, 0xffffff, 1).setDepth(6)
    this.add.rectangle(f.x + 26, f.y + 10, 40, 26, 0x3e9b6f, 1).setDepth(7)
    this.add
      .text(f.x + 46, f.y + 23, '★', { fontFamily: 'sans-serif', fontSize: '20px', color: '#fff' })
      .setOrigin(0.5)
      .setDepth(8)
    this.flagRect = f
  }

  private buildPlayer(): void {
    this.playerRect = this.add
      .rectangle(this.px, this.py, P_W, P_H, 0x7c4dff, 1)
      .setDepth(10)
      .setStrokeStyle(3, 0xffffff)
    this.add.circle(this.px + 4, this.py - 6, 6, 0xffffff, 0.9).setDepth(11)
  }

  private hud(): void {
    this.coinText = this.add
      .text(16, 16, `金币 0 / ${this.level.coins.length}`, {
        fontFamily: 'sans-serif',
        fontSize: '18px',
        color: '#ffd24c'
      })
      .setOrigin(0, 0)
      .setDepth(20)
  }

  // ---- 更新 ----

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000
    this.updateEnemies(dt)
    if (this.frozen) {
      this.syncGraphics()
      return
    }
    this.stepPlayer(dt)
    this.checkCoins()
    this.checkGates()
    this.checkFlag()
    this.checkEnemyHits()
    this.syncGraphics()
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
      if (rect) {
        rect.x = e.ex + e.w / 2
        rect.y = e.ey + e.h / 2
      }
    }
  }

  private checkCoins(): void {
    const a = this.playerAABB()
    for (const c of this.coins) {
      if (c.taken) continue
      if (rectsOverlap(a, c)) {
        c.taken = true
        c.rect.setFillStyle(0x000000, 0.25)
        c.rect.setVisible(false)
        this.coinText.setText(`金币 ${this.coins.filter((x) => x.taken).length} / ${this.coins.length}`)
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
        this.enemyRects.get(e.id)?.setFillStyle(0x888888, 0.5)
        this.enemyRects.get(e.id)?.setVisible(false)
        this.vy = JUMP_VELOCITY * 0.8
        this.cb.onStomp(e.id)
      } else if (this.time.now > this.invulnUntil) {
        this.cb.onHurt('enemy')
        this.invulnUntil = this.time.now + 900
      }
    }
  }

  private syncGraphics(): void {
    this.playerRect.x = this.px
    this.playerRect.y = this.py
  }

  // ---- React 调用的公开方法 ----

  setMove(dir: -1 | 0 | 1): void {
    this.moveDir = dir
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
