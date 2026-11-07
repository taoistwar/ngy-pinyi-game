import type { RoundConfig, ToneQuestion } from './adaptive'
import type { Attempt } from './progress'
import { pointsFor } from './score'
import { TONE_NAMES, markTone, type Tone } from './tone'
import { BY_BASE } from '../data/syllables'

// ---------- 几何 ----------

export type Rect = { x: number; y: number; w: number; h: number }

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
}

// ---------- 关卡数据 ----------

export type GateDef = {
  id: string
  x: number
  y: number
  w: number
  h: number
  base: string
  tone: Tone
  syllableId: string
  initial: string
  final: string
}

export type LevelDef = {
  name: string
  worldWidth: number
  killY: number
  spawn: { x: number; y: number }
  platforms: Rect[]
  coins: Array<Rect & { id: string }>
  enemies: Array<{ id: string; x: number; y: number; w: number; h: number; minX: number; maxX: number }>
  gates: GateDef[]
  flag: Rect
}

export const PLATFORM_MAX_HP = 3
export const COIN_POINTS = 5

/** 玩家碰撞盒尺寸（场景渲染与纯逻辑共用一套，避免两处写死不一致） */
export const PLAYER_W = 26
export const PLAYER_H = 34

/** 掉坑重生时距离平台边缘至少留出的像素，避免刚一落点又踩空 */
export const RESPAWN_EDGE_MARGIN = 24

/**
 * 门的判定区向上延伸的高度。
 * 门的视觉高度只有 44px，而跳跃最高点离地约 92px；不留这段高度的话，
 * 孩子跳着穿过门时根本不会触发答题，会以为门"坏了"。浮台在 170px 以上，不会误触。
 */
export const GATE_TRIGGER_LIFT = 100

/** 门的触发区：从门底一直向上延伸到跳跃高度，走路和跳跃穿过都算进门 */
export function gateTriggerRect(gate: { x: number; y: number; w: number; h: number }): Rect {
  return { x: gate.x, y: gate.y - GATE_TRIGGER_LIFT, w: gate.w, h: gate.h + GATE_TRIGGER_LIFT }
}

/**
 * 掉坑后的重生点：回到最后站稳的位置，但把他从平台边缘往里收一点。
 * 孩子掉下去时往往还按着方向键，若正好重生在边缘会连着掉、几次就血尽。
 */
export function safeRespawnPoint(level: LevelDef, lastSafe: { x: number; y: number } | null): { x: number; y: number } {
  if (!lastSafe) return { ...level.spawn }

  const standY = lastSafe.y
  const support = level.platforms.find(
    (p) => lastSafe.x >= p.x && lastSafe.x <= p.x + p.w && Math.abs(standY - (p.y - PLAYER_H / 2)) <= 2
  )
  if (!support) return { x: lastSafe.x, y: lastSafe.y }

  const min = support.x + PLAYER_W / 2 + RESPAWN_EDGE_MARGIN
  const max = Math.max(min, support.x + support.w - PLAYER_W / 2 - RESPAWN_EDGE_MARGIN)
  return { x: Math.min(Math.max(lastSafe.x, min), max), y: support.y - PLAYER_H / 2 }
}

/** 建议收集目标（用于展示进度，不影响胜负） */
export const TONE_COIN_GOAL = 4

/**
 * 第一张拼音平台关卡：地面 + 浮台 + 缺口（掉下去扣血）。
 * 三个音叉门分别守在三处平台，答对打开；踩小怪、吃金币；走到终点旗帜通关。
 */
export const TONE_LEVEL: LevelDef = {
  name: '声调平原',
  worldWidth: 2400,
  killY: 720,
  spawn: { x: 60, y: 600 },
  platforms: [
    { x: 0, y: 640, w: 400, h: 80 },
    { x: 520, y: 640, w: 360, h: 80 },
    { x: 880, y: 640, w: 420, h: 80 },
    { x: 1300, y: 640, w: 400, h: 80 },
    { x: 1700, y: 640, w: 700, h: 80 },
    { x: 620, y: 470, w: 140, h: 20 },
    { x: 1000, y: 470, w: 120, h: 20 },
    { x: 1450, y: 470, w: 120, h: 20 }
  ],
  coins: [
    { id: 'c1', x: 300, y: 560, w: 24, h: 24 },
    { id: 'c2', x: 660, y: 430, w: 24, h: 24 },
    { id: 'c3', x: 820, y: 560, w: 24, h: 24 },
    { id: 'c4', x: 1040, y: 430, w: 24, h: 24 },
    { id: 'c5', x: 1480, y: 430, w: 24, h: 24 },
    { id: 'c6', x: 1900, y: 560, w: 24, h: 24 }
  ],
  enemies: [
    { id: 'e1', x: 900, y: 610, w: 30, h: 30, minX: 890, maxX: 1250 },
    { id: 'e2', x: 1340, y: 610, w: 30, h: 30, minX: 1310, maxX: 1660 },
    { id: 'e3', x: 1740, y: 610, w: 30, h: 30, minX: 1710, maxX: 2050 }
  ],
  gates: [
    {
      id: 'g1',
      x: 700,
      y: 596,
      w: 60,
      h: 44,
      base: 'ma',
      tone: 2,
      syllableId: 'ma_2',
      initial: 'm',
      final: 'a'
    },
    {
      id: 'g2',
      x: 1080,
      y: 596,
      w: 60,
      h: 44,
      base: 'ba',
      tone: 4,
      syllableId: 'ba_4',
      initial: 'b',
      final: 'a'
    },
    {
      id: 'g3',
      x: 1520,
      y: 596,
      w: 60,
      h: 44,
      base: 'la',
      tone: 1,
      syllableId: 'la_1',
      initial: 'l',
      final: 'a'
    }
  ],
  flag: { x: 2280, y: 540, w: 40, h: 100 }
}

// ---------- 运行时状态 ----------

export type PlatformPhase = 'playing' | 'gate' | 'won' | 'lost'

export type GateState = {
  id: string
  open: boolean
  attempts: number
  lastChosen: Tone | null
  points: number
  firstTry: boolean
  // 结算所需的关卡定义快照
  base: string
  tone: Tone
  syllableId: string
  initial: string
  final: string
}

export type PlatformRun = {
  phase: PlatformPhase
  hp: number
  maxHp: number
  coinsCollected: string[]
  stomped: string[]
  gates: GateState[]
  activeGateId: string | null
}

export function createPlatformRun(level: LevelDef): PlatformRun {
  return {
    phase: 'playing',
    hp: PLATFORM_MAX_HP,
    maxHp: PLATFORM_MAX_HP,
    coinsCollected: [],
    stomped: [],
    gates: level.gates.map((g) => ({
      id: g.id,
      open: false,
      attempts: 0,
      lastChosen: null,
      points: 0,
      firstTry: false,
      base: g.base,
      tone: g.tone,
      syllableId: g.syllableId,
      initial: g.initial,
      final: g.final
    })),
    activeGateId: null
  }
}

/** 吃金币（幂等：已收集的不再计） */
export function collectCoin(run: PlatformRun, id: string): PlatformRun {
  if (run.phase !== 'playing' && run.phase !== 'gate') return run
  if (run.coinsCollected.includes(id)) return run
  return { ...run, coinsCollected: [...run.coinsCollected, id] }
}

/** 踩小怪：第一次返回 bounced，之后已被踩死不再反弹 */
export function stompEnemy(run: PlatformRun, id: string): { run: PlatformRun; bounced: boolean } {
  if (run.stomped.includes(id)) return { run, bounced: false }
  return { run: { ...run, stomped: [...run.stomped, id] }, bounced: true }
}

/** 受击（被小怪顶到 / 掉入缺口）：扣 1 血，血尽进 lost */
export function hurt(run: PlatformRun, _source: 'enemy' | 'pit'): PlatformRun {
  if (run.phase === 'won' || run.phase === 'lost') return run
  const hp = run.hp - 1
  const next: PlatformRun = { ...run, hp }
  if (hp <= 0) {
    next.hp = 0
    next.phase = 'lost'
  }
  return next
}

/** 走进一扇（未开的）门：切到 gate 阶段，等待答题 */
export function enterGate(run: PlatformRun, gateId: string): PlatformRun {
  if (run.phase !== 'playing') return run
  const gate = run.gates.find((g) => g.id === gateId)
  if (!gate || gate.open) return run
  return { ...run, phase: 'gate', activeGateId: gateId }
}

/** 在 gate 阶段提交一个声调 */
export function resolveGate(run: PlatformRun, level: LevelDef, gateId: string, tone: Tone): PlatformRun {
  if (run.phase !== 'gate') return run
  const def = level.gates.find((g) => g.id === gateId)
  if (!def) return run

  const gates = run.gates.map((g) => ({ ...g }))
  const target = gates.find((g) => g.id === gateId)!
  target.attempts += 1
  target.lastChosen = tone

  if (tone === def.tone) {
    target.firstTry = target.attempts === 1
    target.points = pointsFor({ firstTry: target.firstTry, solved: true })
    target.open = true
    return { ...run, gates, phase: 'playing', activeGateId: null }
  }

  const hp = run.hp - 1
  const next: PlatformRun = { ...run, gates, hp }
  if (hp <= 0) {
    next.hp = 0
    next.phase = 'lost'
  }
  return next
}

/** 到达终点旗帜：所有门都开才通关 */
export function reachFlag(run: PlatformRun, level: LevelDef): PlatformRun {
  if (run.phase === 'lost') return run
  if (!level.gates.every((g) => run.gates.find((x) => x.id === g.id)?.open)) return run
  return { ...run, phase: 'won', activeGateId: null }
}

// ---------- 结算 ----------

export type PlatformResult = {
  id: string
  label: string
  expected: string
  chosen: string
  correct: boolean
  points: number
}

export type PlatformSummary = {
  config: RoundConfig
  results: PlatformResult[]
  attempts: Attempt[]
  score: number
  coins: number
}

export function platformSummary(run: PlatformRun, config: RoundConfig): PlatformSummary {
  const results: PlatformResult[] = []
  const attempts: Attempt[] = []
  let gatePoints = 0

  for (const st of run.gates) {
    gatePoints += st.points
    results.push({
      id: st.syllableId,
      label: markTone(st.base, st.tone),
      expected: TONE_NAMES[st.tone],
      chosen: st.lastChosen ? TONE_NAMES[st.lastChosen] : '—',
      correct: st.open,
      points: st.points
    })
    if (st.open) {
      attempts.push({
        ts: Date.now(),
        level: 1,
        syllableId: st.syllableId,
        base: st.base,
        initial: st.initial,
        final: st.final,
        tone: st.tone,
        chosenTone: st.lastChosen ?? st.tone,
        correctFirstTry: st.firstTry,
        hintUsed: !st.firstTry
      })
    }
  }

  const score = gatePoints + run.coinsCollected.length * COIN_POINTS

  return {
    config,
    results,
    attempts,
    score,
    coins: run.coinsCollected.length
  }
}

/**
 * 取某扇门的作答信息：门对应的音节（ToneQuestion.target）+ 该基本音节的全部声调（options）。
 * 供界面层播放音节并给出四个声调选项，避免 screen 直接 import data。
 */
export function gateToneQuestion(gate: GateDef): ToneQuestion {
  const group = BY_BASE.get(gate.base)
  if (!group) {
    throw new Error(`unknown base ${gate.base}`)
  }
  const target = group.find((s) => s.tone === gate.tone) ?? group[0]
  return { kind: 'tone', target, options: group }
}
