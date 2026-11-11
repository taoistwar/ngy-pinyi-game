import Phaser from 'phaser'
import type { GateDef, LevelDef, Rect } from '../../game/platform'
import {
  SCENE_COLORS as C,
  VIEW_H,
  VIEW_W,
  isFloatingPlatform,
  platformDecor,
  skyColorAt,
  starField,
  type Decor
} from './palette'

/**
 * 「声调冒险」的纯绘制层：黄昏夜空、草岛、金币、小怪、音叉门、旗帜与小侦探。
 * 这里不参与任何碰撞/计分判定，PlatformerScene 只负责把游戏对象交给这些函数画出来。
 */

type Layer = Phaser.GameObjects.Graphics
type Container = Phaser.GameObjects.Container

/** 只用到 setVisible 的游戏对象（Graphics / Text / Container 都满足） */
export type VisibleObject = { setVisible: (visible: boolean) => unknown }

export type GateVisual = {
  frame: VisibleObject
  deco: VisibleObject[]
  sensor: Phaser.GameObjects.Rectangle
}

export type Floater = {
  text: Phaser.GameObjects.Text
  born: number
  baseY: number
}

/**
 * 远景层统一用 setScrollFactor(x, 0)：垂直方向不跟相机滚动，
 * 于是绘制时的 y 就等于屏幕 y（0..VIEW_H），不用再换算世界坐标。
 */
function layer(scene: Phaser.Scene, scrollX: number, scrollY: number, depth: number): Layer {
  return scene.add.graphics().setScrollFactor(scrollX, scrollY).setDepth(depth)
}

function hash(seed: number, x: number): number {
  return (Math.abs(x * 7919 + seed * 104729) % 47) / 47
}

// ---------- 远景 ----------

function drawCloud(g: Layer, x: number, y: number, scale: number): void {
  g.fillStyle(C.cloud, 0.1)
  g.fillEllipse(x, y, 116 * scale, 24 * scale)
  g.fillEllipse(x - 28 * scale, y - 8 * scale, 54 * scale, 34 * scale)
  g.fillEllipse(x + 12 * scale, y - 13 * scale, 70 * scale, 44 * scale)
  g.fillEllipse(x + 48 * scale, y - 2 * scale, 44 * scale, 26 * scale)
  g.fillStyle(C.cloud, 0.07)
  g.fillEllipse(x - 6 * scale, y + 10 * scale, 96 * scale, 16 * scale)
}

function drawHills(g: Layer, width: number, baseY: number, hillH: number, step: number, color: number, seed: number): void {
  g.fillStyle(color, 1)
  for (let x = -step; x < width + step; x += step) {
    const h = hillH * (0.72 + hash(seed, x) * 0.5)
    g.fillEllipse(x + step / 2, baseY + h * 0.18, step * 1.55, h * 2)
  }
  g.fillRect(0, baseY, width, 720 - baseY)
}

function drawShrubs(g: Layer, width: number, seed: number): void {
  g.fillStyle(C.tree, 0.72)
  for (let x = 90; x < width; x += 210) {
    const jitter = hash(seed, x) * 22
    const y = 448 + jitter * 0.2
    const h = 22 + jitter * 0.35
    g.fillRect(x - 2, y - h * 0.45, 4, h * 0.7)
    g.fillEllipse(x, y - h * 0.6, 24, h * 0.95)
    g.fillEllipse(x, y - h, 16, h * 0.75)
    g.fillStyle(C.tree, 0.45)
    g.fillEllipse(x - 26, y - 4, 22, 12)
    g.fillStyle(C.tree, 0.72)
  }
}

export function drawBackdrop(scene: Phaser.Scene, level: LevelDef): void {
  // 世界底色的兜底层：即使固定层失效，滚动到任何位置也不会露出黑底
  const base = layer(scene, 1, 1, -101)
  base.fillStyle(C.skyMid, 1)
  base.fillRect(0, 0, level.worldWidth, 720)

  // 固定屏幕的黄昏渐变（0 顶部夜空 → 0.5 暮紫 → 1 地平线暖光）
  const sky = layer(scene, 0, 0, -100)
  const bandH = VIEW_H / 56
  for (let i = 0; i < 56; i++) {
    sky.fillStyle(skyColorAt(i / 55), 1)
    sky.fillRect(0, i * bandH, VIEW_W, bandH + 1)
  }
  for (let i = 0; i < 9; i++) {
    sky.fillStyle(C.skyHorizon, 0.045)
    sky.fillRect(0, VIEW_H - 168 + i * 12, VIEW_W, 14)
  }

  // 星星与月牙
  const night = layer(scene, 0, 0, -98)
  for (const s of starField(48, 3)) {
    night.fillStyle(C.star, s.alpha)
    night.fillCircle(s.x, s.y, s.r)
    if (s.r > 1.72) {
      night.lineStyle(1, C.star, s.alpha * 0.55)
      night.lineBetween(s.x - 5, s.y, s.x + 5, s.y)
      night.lineBetween(s.x, s.y - 5, s.x, s.y + 5)
    }
  }
  const mx = 328
  const my = 84
  for (const [r, alpha] of [
    [48, 0.05],
    [35, 0.08],
    [25, 0.13]
  ] as const) {
    night.fillStyle(C.moon, alpha)
    night.fillCircle(mx, my, r)
  }
  night.fillStyle(C.moon, 1)
  night.fillCircle(mx, my, 17)
  night.fillStyle(skyColorAt(0.14), 1)
  night.fillCircle(mx + 8, my - 6, 15)

  // 云、三层山、松树剪影：不同滚动系数做视差，y 直接用屏幕坐标
  const clouds = layer(scene, 0.35, 0, -90)
  for (let i = 0; i < 9; i++) {
    drawCloud(clouds, 130 + i * 285, 95 + (i % 3) * 34, 0.8 + (i % 2) * 0.35)
  }
  drawHills(layer(scene, 0.25, 0, -80), level.worldWidth, 452, 170, 240, C.hillFar, 1)
  drawHills(layer(scene, 0.5, 0, -78), level.worldWidth, 458, 130, 190, C.hillMid, 5)
  const near = layer(scene, 0.8, 0, -76)
  drawHills(near, level.worldWidth, 466, 92, 140, C.hillNear, 9)
  drawShrubs(near, level.worldWidth, 9)

  // 峡谷：只有平台缺口能看见，提示「别掉下去」
  const gorge = layer(scene, 1, 1, -20)
  gorge.fillStyle(C.gorge, 1)
  gorge.fillRect(0, 640, level.worldWidth, 80)
  for (let i = 0; i < 14; i++) {
    gorge.fillStyle(0x6f7bb0, 0.06)
    gorge.fillEllipse(120 + i * 190, 690 - (i % 3) * 12, 180, 26)
  }
}

// ---------- 平台 ----------

function drawDecor(g: Layer, decor: Decor, topY: number): void {
  const x = decor.x
  if (decor.kind === 'grass') {
    g.fillStyle(C.grassDark, 1)
    for (let i = -1; i <= 1; i++) {
      g.fillTriangle(x + i * 5 - 2, topY, x + i * 5 + 1, topY - 8 - (i === 0 ? 3 : 0), x + i * 5 + 4, topY)
    }
    return
  }
  if (decor.kind === 'flower') {
    g.lineStyle(2, C.grassDark, 1)
    g.lineBetween(x, topY, x, topY - 11)
    g.fillStyle(C.flowerPink, 1)
    for (const [dx, dy] of [
      [-4, -12],
      [4, -12],
      [0, -16],
      [0, -8]
    ] as const) {
      g.fillCircle(x + dx, topY + dy, 3)
    }
    g.fillStyle(C.flower, 1)
    g.fillCircle(x, topY - 12, 2.6)
    return
  }
  g.fillStyle(0xfff1dc, 1)
  g.fillRoundedRect(x - 3, topY - 8, 6, 9, 2)
  g.fillStyle(C.mushroom, 1)
  g.fillEllipse(x, topY - 8, 18, 11)
  g.fillStyle(0xffffff, 0.8)
  g.fillCircle(x - 4, topY - 10, 1.8)
  g.fillCircle(x + 4, topY - 7, 1.4)
}

export function drawPlatform(scene: Phaser.Scene, p: Rect, seed: number): void {
  const g = scene.add.graphics().setDepth(4)
  const floating = isFloatingPlatform(p)

  g.fillStyle(0x101a33, 0.35)
  g.fillRoundedRect(p.x + 5, p.y + 12, p.w, Math.min(p.h, 78), 10)
  g.fillStyle(C.soilDark, 1)
  g.fillRoundedRect(p.x, p.y + 7, p.w, p.h - 7, 10)
  g.fillStyle(C.soil, 1)
  g.fillRoundedRect(p.x + 3, p.y + 9, p.w - 6, Math.min(p.h - 13, 56), 8)

  g.lineStyle(1, C.soilLight, 0.32)
  for (let by = p.y + 30; by < p.y + p.h - 6; by += 22) {
    g.lineBetween(p.x + 8, by, p.x + p.w - 8, by)
  }
  for (let bx = p.x + 34; bx < p.x + p.w - 12; bx += 46) {
    g.lineBetween(bx, p.y + 16, bx, p.y + Math.min(p.h - 6, 28))
  }

  if (floating) {
    g.fillStyle(C.soilDark, 1)
    for (let i = 0; i < 3; i++) {
      const cx = p.x + p.w * (0.24 + i * 0.26)
      g.fillTriangle(cx - 8, p.y + p.h - 2, cx + 8, p.y + p.h - 2, cx, p.y + p.h + 15)
    }
  }

  g.fillStyle(C.grassDark, 1)
  g.fillRoundedRect(p.x - 2, p.y, p.w + 4, 12, 6)
  g.fillStyle(C.grass, 1)
  g.fillRoundedRect(p.x, p.y, p.w, 7, 4)
  for (let x = p.x + 10; x < p.x + p.w - 8; x += 26) {
    g.fillTriangle(x, p.y + 2, x + 4, p.y - 6, x + 8, p.y + 2)
  }
  for (const decor of platformDecor(p, seed)) drawDecor(g, decor, p.y)
}

// ---------- 可交互物件 ----------

export function createCoin(scene: Phaser.Scene, c: Rect): Container {
  const parts = [
    scene.add.circle(0, 0, 17, C.coin, 0.13),
    scene.add.circle(0, 0, 12, C.coinEdge, 1).setStrokeStyle(2, 0xa8651b, 1),
    scene.add.circle(0, 0, 9.4, C.coin, 1),
    scene.add.star(0, 0.5, 5, 2.5, 5.1, 0xb9761f, 1),
    scene.add.circle(-3.6, -3.8, 2.5, C.coinShine, 0.95)
  ]
  return scene.add.container(c.x + c.w / 2, c.y + c.h / 2, parts).setDepth(9)
}

export function createEnemy(scene: Phaser.Scene, e: { w: number; h: number }): Container {
  const parts: Phaser.GameObjects.GameObject[] = [
    scene.add.ellipse(0, e.h / 2 + 3, e.w + 12, 7, 0x101a33, 0.3),
    scene.add.triangle(-9, -e.h / 2, -14, -e.h / 2 + 9, -9, -e.h / 2 - 10, -3, -e.h / 2 + 2, C.enemyDark, 1),
    scene.add.triangle(9, -e.h / 2, 3, -e.h / 2 + 2, 9, -e.h / 2 - 10, 14, -e.h / 2 + 9, C.enemyDark, 1),
    scene.add.ellipse(0, 2, e.w + 8, e.h + 6, C.enemy, 1).setStrokeStyle(2, C.enemyDark, 1),
    scene.add.ellipse(0, 9, e.w - 4, e.h / 2, 0xffb0a0, 0.5),
    scene.add.ellipse(-10, e.h / 2 + 2, 11, 6, C.enemyDark, 1),
    scene.add.ellipse(10, e.h / 2 + 2, 11, 6, C.enemyDark, 1),
    scene.add.circle(-6, -4, 5, 0xffffff, 1),
    scene.add.circle(6, -4, 5, 0xffffff, 1),
    scene.add.circle(-5, -3, 2.4, 0x2b2452, 1),
    scene.add.circle(7, -3, 2.4, 0x2b2452, 1),
    scene.add.circle(-5.8, -4.2, 0.9, 0xffffff, 1),
    scene.add.circle(6.2, -4.2, 0.9, 0xffffff, 1),
    scene.add.circle(-12, 3, 3, C.flowerPink, 0.65),
    scene.add.circle(12, 3, 3, C.flowerPink, 0.65)
  ]
  return scene.add.container(0, 0, parts).setDepth(9)
}

export function createGate(scene: Phaser.Scene, gate: GateDef): GateVisual {
  const cx = gate.x + gate.w / 2
  const bottom = gate.y + gate.h
  const w = gate.w + 26
  const h = 104
  const top = bottom - h
  const g = scene.add.graphics().setDepth(6)

  g.fillStyle(0x101a33, 0.35)
  g.fillRoundedRect(cx - w / 2 + 5, top + 6, w, h, 16)
  g.fillStyle(C.gateShade, 1)
  g.fillRoundedRect(cx - w / 2, top, w, h, 16)
  g.fillStyle(C.gateFrame, 1)
  g.fillRoundedRect(cx - w / 2 + 4, top + 4, w - 8, h - 6, 13)
  g.fillStyle(C.gateInner, 1)
  g.fillRoundedRect(cx - w / 2 + 11, top + 14, w - 22, h - 16, 11)
  g.fillStyle(0xffffff, 0.22)
  g.fillRoundedRect(cx - w / 2 + 6, top + 8, 4, h - 18, 2)

  // 门洞里的音叉与问号
  g.lineStyle(4, C.gateGlow, 0.9)
  g.lineBetween(cx, bottom - 20, cx, bottom - 58)
  g.lineBetween(cx - 11, bottom - 58, cx - 11, bottom - 76)
  g.lineBetween(cx + 11, bottom - 58, cx + 11, bottom - 76)
  g.fillStyle(C.gateGlow, 0.9)
  g.fillCircle(cx - 11, bottom - 78, 4)
  g.fillCircle(cx + 11, bottom - 78, 4)
  g.fillRoundedRect(cx - 14, bottom - 58, 28, 5, 2)

  // 两侧小灯与门楣招牌
  for (const side of [-1, 1]) {
    const lx = cx + side * (w / 2 + 4)
    g.fillStyle(C.gateGlow, 0.16)
    g.fillCircle(lx, top + 24, 14)
    g.fillStyle(C.gateGlow, 1)
    g.fillCircle(lx, top + 24, 5)
  }
  g.fillStyle(C.gateShade, 1)
  g.fillRoundedRect(cx - 46, top - 26, 92, 24, 12)
  g.fillStyle(C.gateGlow, 0.35)
  g.fillRoundedRect(cx - 43, top - 23, 86, 4, 2)

  const label = scene.add
    .text(cx, top - 14, '♪ 听音开门', {
      fontFamily: 'sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fff6e2'
    })
    .setOrigin(0.5)
    .setDepth(9)
  const note = scene.add
    .text(cx, top + 28, '?', {
      fontFamily: 'sans-serif',
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#ffe4a8'
    })
    .setOrigin(0.5)
    .setDepth(9)

  const sensor = scene.add.rectangle(cx, gate.y + gate.h / 2, gate.w, gate.h, 0x000000, 0)
  return { frame: g, deco: [label, note], sensor }
}

export function drawFlag(scene: Phaser.Scene, f: Rect): void {
  const g = scene.add.graphics().setDepth(6)
  const x = f.x + 6
  g.fillStyle(C.flag, 0.09)
  g.fillRoundedRect(x - 24, f.y - 46, 62, f.h + 66, 26)
  g.fillStyle(C.soilDark, 1)
  g.fillRoundedRect(f.x - 10, f.y + f.h - 8, 44, 14, 6)
  g.fillStyle(C.grass, 1)
  g.fillRoundedRect(f.x - 10, f.y + f.h - 8, 44, 5, 3)
  g.fillStyle(C.flagPole, 1)
  g.fillRoundedRect(x - 3, f.y, 6, f.h, 3)
  g.fillStyle(0xffffff, 0.5)
  g.fillRoundedRect(x - 2, f.y + 5, 2, f.h - 14, 1)
  g.fillStyle(C.flag, 1)
  g.fillTriangle(x + 3, f.y + 4, x + 52, f.y + 18, x + 3, f.y + 34)
  g.fillStyle(0xffffff, 0.26)
  g.fillTriangle(x + 3, f.y + 4, x + 52, f.y + 18, x + 3, f.y + 17)
  scene.add.star(x + 23, f.y + 18, 5, 3, 6, 0xffffff, 0.95).setDepth(7)
  scene.add
    .text(x + 22, f.y - 22, '终点', {
      fontFamily: 'sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#fff6e2'
    })
    .setOrigin(0.5)
    .setDepth(7)
}

export function createPlayer(scene: Phaser.Scene, x: number, y: number): Container {
  const parts: Phaser.GameObjects.GameObject[] = [
    scene.add.ellipse(-6, 15, 9, 7, 0x202a4f, 1),
    scene.add.ellipse(6, 15, 9, 7, 0x202a4f, 1),
    scene.add.rectangle(0, 6, 22, 18, C.playerCoat, 1),
    scene.add.circle(-11, 6, 9, C.playerCoat, 1),
    scene.add.circle(11, 6, 9, C.playerCoat, 1),
    scene.add.rectangle(0, 12, 22, 4, C.playerCoatDark, 1),
    scene.add.rectangle(0, -2, 20, 4, C.playerScarf, 1),
    scene.add.rectangle(9, 1, 6, 10, C.playerScarf, 1).setAngle(28),
    scene.add.circle(0, -9, 9.5, C.playerSkin, 1),
    scene.add.circle(-3.5, -9, 1.5, 0x2b2452, 1),
    scene.add.circle(3.5, -9, 1.5, 0x2b2452, 1),
    scene.add.circle(6.5, -6, 2.3, C.flowerPink, 0.55),
    scene.add.rectangle(0, -17, 24, 4, C.playerHat, 1),
    scene.add.ellipse(0, -21, 19, 13, C.playerHat, 1),
    scene.add.rectangle(0, -18, 19, 2.5, C.playerScarf, 1)
  ]
  return scene.add.container(x, y, parts).setDepth(12)
}

// ---------- 轻量动效（不用 tween，避免与手动物理抢状态） ----------

export function animateCoin(visual: Container, baseY: number, time: number, phase: number): void {
  visual.y = baseY + Math.sin(time / 320 + phase) * 3
  visual.setScale(0.92 + Math.abs(Math.sin(time / 420 + phase)) * 0.08, 1)
}

export function animateEnemy(visual: Container, baseY: number, time: number, phase: number, dir: number): void {
  visual.y = baseY - Math.abs(Math.sin(time / 180 + phase)) * 2
  visual.setScale(dir < 0 ? -1 : 1, 1)
}

export function animatePlayer(
  visual: Container,
  x: number,
  y: number,
  time: number,
  dir: number,
  grounded: boolean,
  facing: number
): void {
  visual.x = x
  visual.y = y + (grounded && dir !== 0 ? Math.sin(time / 60) * 0.8 : 0)
  visual.setScale(facing < 0 ? -1 : 1, 1)
}

export function spawnFloater(scene: Phaser.Scene, x: number, y: number, label: string, color = '#ffe08a'): Floater {
  const text = scene.add
    .text(x, y, label, {
      fontFamily: 'sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color
    })
    .setOrigin(0.5)
    .setDepth(24)
  return { text, born: scene.time.now, baseY: y }
}

export function updateFloaters(list: Floater[], now: number): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const floater = list[i]
    const age = now - floater.born
    if (age >= 700) {
      floater.text.destroy()
      list.splice(i, 1)
      continue
    }
    floater.text.y = floater.baseY - age * 0.045
    floater.text.setAlpha(1 - age / 700)
  }
}
