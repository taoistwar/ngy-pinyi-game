/**
 * 「声调冒险」场景的配色与静态装饰布局。
 * 纯叶子模块：不依赖 Phaser、不碰 DOM，方便单独测试，让 scenery.ts 只负责绘制。
 */

export const VIEW_W = 400
export const VIEW_H = 520

/** 黄昏夜空 + 暖色点缀，与米黄纸感外壳呼应 */
export const SCENE_COLORS = {
  skyTop: 0x1b2a52,
  skyMid: 0x5a4a8c,
  skyHorizon: 0xf5b078,
  star: 0xfff6d8,
  moon: 0xffedc4,
  cloud: 0xffffff,
  hillFar: 0x5c5494,
  hillMid: 0x423c72,
  hillNear: 0x2f2d55,
  tree: 0x232543,
  gorge: 0x1a2240,
  soil: 0x7d5544,
  soilDark: 0x55392f,
  soilLight: 0xa4745a,
  grass: 0x63d69a,
  grassDark: 0x2f9b70,
  flower: 0xffd45e,
  flowerPink: 0xff9aa8,
  mushroom: 0xff7f6e,
  coin: 0xffd45e,
  coinEdge: 0xd9932a,
  coinShine: 0xfff6cf,
  enemy: 0xee6d63,
  enemyDark: 0xb94343,
  gateFrame: 0xffd8a0,
  gateShade: 0xc98a4b,
  gateInner: 0x2b2452,
  gateGlow: 0xffe4a8,
  playerCoat: 0x4b6bf5,
  playerCoatDark: 0x2e47b0,
  playerSkin: 0xffd9b0,
  playerHat: 0x2b3c6e,
  playerScarf: 0xffd45e,
  flag: 0xffd45e,
  flagPole: 0xf3ead8
} as const

type Rgb = { r: number; g: number; b: number }

function unpack(color: number): Rgb {
  return { r: (color >> 16) & 0xff, g: (color >> 8) & 0xff, b: color & 0xff }
}

function pack({ r, g, b }: Rgb): number {
  return (r << 16) | (g << 8) | b
}

/** 线性混合两个 0xRRGGBB 颜色；t 会被夹到 [0, 1]，非有限值按 0 处理 */
export function mixColor(from: number, to: number, t: number): number {
  const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0
  const a = unpack(from)
  const b = unpack(to)
  return pack({
    r: Math.round(a.r + (b.r - a.r) * k),
    g: Math.round(a.g + (b.g - a.g) * k),
    b: Math.round(a.b + (b.b - a.b) * k)
  })
}

/** 天空三段渐变：0 顶部夜空 → 0.5 暮紫 → 1 地平线暖光 */
export function skyColorAt(t: number): number {
  const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0
  if (k <= 0.5) return mixColor(SCENE_COLORS.skyTop, SCENE_COLORS.skyMid, k / 0.5)
  return mixColor(SCENE_COLORS.skyMid, SCENE_COLORS.skyHorizon, (k - 0.5) / 0.5)
}

/** 确定性伪随机：相同 seed + index 永远得到同一个 [0,1) 值，避免每帧星星乱闪 */
function noise(seed: number, index: number): number {
  const v = Math.sin((seed + 1) * 91.7 + index * 127.1) * 43758.5453
  return v - Math.floor(v)
}

export type Star = { x: number; y: number; r: number; alpha: number }

/** 固定在屏幕上的星空（不随相机滚动），只覆盖画布上半部分 */
export function starField(count: number, seed = 1): Star[] {
  if (count <= 0) return []
  return Array.from({ length: count }, (_, i) => ({
    x: 8 + noise(seed, i * 4) * (VIEW_W - 16),
    y: 6 + noise(seed, i * 4 + 1) * (VIEW_H * 0.55 - 20),
    r: 0.6 + noise(seed, i * 4 + 2) * 1.4,
    alpha: 0.35 + noise(seed, i * 4 + 3) * 0.65
  }))
}

/** 薄平台画成浮空草岛，厚平台画成地面土块 */
export function isFloatingPlatform(rect: { h: number }): boolean {
  return rect.h <= 24
}

export type Decor = { x: number; kind: 'flower' | 'grass' | 'mushroom' }

/** 平台顶部的花/草/小蘑菇，留 12px 边距，全部落在可站立区域内 */
export function platformDecor(rect: { x: number; y: number; w: number; h: number }, seed: number): Decor[] {
  const min = rect.x + 12
  const max = rect.x + rect.w - 12
  if (max <= min) return []
  const count = Math.max(1, Math.floor(rect.w / 90))
  const step = (max - min) / count
  const kinds: Decor['kind'][] = ['flower', 'grass', 'mushroom']
  return Array.from({ length: count }, (_, i) => ({
    x: min + step * (i + 0.5 + (noise(seed, i + 1) - 0.5) * 0.5),
    kind: kinds[Math.floor(noise(seed, i + 41) * kinds.length)]
  }))
}
