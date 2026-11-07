import { describe, expect, it } from 'vitest'
import {
  COIN_POINTS,
  PLAYER_H,
  PLAYER_W,
  PLATFORM_MAX_HP,
  RESPAWN_EDGE_MARGIN,
  TONE_COIN_GOAL,
  TONE_LEVEL,
  collectCoin,
  gateTriggerRect,
  safeRespawnPoint,
  createPlatformRun,
  enterGate,
  hurt,
  pointInRect,
  reachFlag,
  rectsOverlap,
  resolveGate,
  stompEnemy,
  platformSummary,
  type PlatformRun
} from './platform'
import type { ToneQuestion } from './adaptive'
import type { Tone } from './tone'
import { BY_BASE } from '../data/syllables'

function gateQ(base: string, tone: Tone): ToneQuestion {
  const group = BY_BASE.get(base)
  if (!group) throw new Error(`unknown base ${base}`)
  return { kind: 'tone', target: group.find((s) => s.tone === tone)!, options: group }
}

void gateQ

describe('rectsOverlap / pointInRect', () => {
  it('rects overlap when they intersect, not when apart', () => {
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true)
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 })).toBe(false)
    expect(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 10, h: 10 })).toBe(true)
  })

  it('pointInRect is inclusive on edges', () => {
    expect(pointInRect(5, 5, { x: 0, y: 0, w: 10, h: 10 })).toBe(true)
    expect(pointInRect(0, 0, { x: 0, y: 0, w: 10, h: 10 })).toBe(true)
    expect(pointInRect(10, 0, { x: 0, y: 0, w: 10, h: 10 })).toBe(true)
    expect(pointInRect(11, 0, { x: 0, y: 0, w: 10, h: 10 })).toBe(false)
  })
})

describe('safeRespawnPoint', () => {
  const floor = TONE_LEVEL.platforms[0] // x 0..400, y 640
  const standY = floor.y - PLAYER_H / 2

  it('falls back to the level spawn when the player never stood anywhere', () => {
    expect(safeRespawnPoint(TONE_LEVEL, null)).toEqual(TONE_LEVEL.spawn)
  })

  it('keeps a mid-platform position untouched', () => {
    expect(safeRespawnPoint(TONE_LEVEL, { x: 200, y: standY })).toEqual({ x: 200, y: standY })
  })

  it('pulls the point back inside the platform when the player fell off its edge', () => {
    const edge = { x: floor.x + floor.w - 3, y: standY }
    const point = safeRespawnPoint(TONE_LEVEL, edge)
    expect(point.y).toBe(standY)
    expect(point.x).toBeLessThanOrEqual(floor.x + floor.w - PLAYER_W / 2 - RESPAWN_EDGE_MARGIN)
    expect(point.x).toBeGreaterThan(edge.x - 60)
  })

  it('works on floating platforms too', () => {
    const platform = TONE_LEVEL.platforms.find((p) => p.w < 200)!
    const y = platform.y - PLAYER_H / 2
    const point = safeRespawnPoint(TONE_LEVEL, { x: platform.x + 2, y })
    expect(point).toEqual({ x: platform.x + PLAYER_W / 2 + RESPAWN_EDGE_MARGIN, y })
  })

  it('returns the raw point when it is not supported by any platform', () => {
    expect(safeRespawnPoint(TONE_LEVEL, { x: 300, y: 120 })).toEqual({ x: 300, y: 120 })
  })
})

describe('gateTriggerRect', () => {
  const gate = TONE_LEVEL.gates[0]
  const groundTop = gate.y + gate.h
  const standCenterY = groundTop - PLAYER_H / 2

  function playerAt(centerY: number) {
    return { x: gate.x + gate.w / 2 - PLAYER_W / 2, y: centerY - PLAYER_H / 2, w: PLAYER_W, h: PLAYER_H }
  }

  it('still covers the gate itself so walking into it triggers', () => {
    const trigger = gateTriggerRect(gate)
    expect(trigger.x).toBe(gate.x)
    expect(trigger.y).toBeLessThanOrEqual(gate.y)
    expect(trigger.y + trigger.h).toBe(gate.y + gate.h)
  })

  it('reaches the jump apex so hopping over the gate still triggers', () => {
    const apexCenterY = standCenterY - 90 // 跳跃最高点约离地 92px
    const apex = playerAt(apexCenterY)
    expect(rectsOverlap(apex, gate)).toBe(false)
    expect(rectsOverlap(apex, gateTriggerRect(gate))).toBe(true)
  })

  it('does not reach a floating platform above the gate', () => {
    const floater = TONE_LEVEL.platforms.find((p) => p.x <= gate.x && p.x + p.w >= gate.x + gate.w && p.y < gate.y)!
    const standOnFloater = playerAt(floater.y - PLAYER_H / 2)
    expect(rectsOverlap(standOnFloater, gateTriggerRect(gate))).toBe(false)
  })
})

describe('TONE_LEVEL', () => {
  it('has platforms, coins, enemies, gates and a flag', () => {
    expect(TONE_LEVEL.platforms.length).toBeGreaterThan(0)
    expect(TONE_LEVEL.coins.length).toBeGreaterThan(0)
    expect(TONE_LEVEL.enemies.length).toBeGreaterThan(0)
    expect(TONE_LEVEL.gates.length).toBeGreaterThan(0)
    expect(TONE_LEVEL.flag.x).toBeGreaterThan(TONE_LEVEL.worldWidth / 2)
  })

  it('every enemy patrol range stays within the world and wider than zero', () => {
    for (const e of TONE_LEVEL.enemies) {
      expect(e.minX).toBeGreaterThanOrEqual(0)
      expect(e.maxX).toBeLessThanOrEqual(TONE_LEVEL.worldWidth)
      expect(e.maxX).toBeGreaterThan(e.minX)
    }
  })

  it('gates sit just above a platform', () => {
    for (const g of TONE_LEVEL.gates) {
      const supported = TONE_LEVEL.platforms.some(
        (p) => p.x <= g.x + g.w && p.x + p.w >= g.x && Math.abs(p.y - (g.y + g.h)) < 2
      )
      expect(supported).toBe(true)
    }
  })
})

function makeRun(): PlatformRun {
  return createPlatformRun(TONE_LEVEL)
}

describe('createPlatformRun', () => {
  it('starts playing with full HP and closed gates', () => {
    const run = makeRun()
    expect(run.phase).toBe('playing')
    expect(run.hp).toBe(PLATFORM_MAX_HP)
    expect(run.maxHp).toBe(PLATFORM_MAX_HP)
    expect(run.coinsCollected).toHaveLength(0)
    expect(run.stomped).toHaveLength(0)
    expect(run.gates.every((g) => !g.open)).toBe(true)
    expect(run.activeGateId).toBeNull()
  })
})

describe('collectCoin', () => {
  it('adds a coin once and is idempotent', () => {
    const run = makeRun()
    const id = TONE_LEVEL.coins[0].id
    const once = collectCoin(run, id)
    expect(once.coinsCollected).toHaveLength(1)
    const again = collectCoin(once, id)
    expect(again).toBe(once)
  })
})

describe('stompEnemy', () => {
  it('marks the enemy stomped once and reports a bounce', () => {
    const run = makeRun()
    const id = TONE_LEVEL.enemies[0].id
    const first = stompEnemy(run, id)
    expect(first.bounced).toBe(true)
    expect(first.run.stomped).toContain(id)
    const second = stompEnemy(first.run, id)
    expect(second.bounced).toBe(false)
  })
})

describe('hurt', () => {
  it('drops HP and enters lost at zero', () => {
    let s = hurt(makeRun(), 'pit')
    expect(s.hp).toBe(PLATFORM_MAX_HP - 1)
    expect(s.phase).toBe('playing')
    s = hurt(s, 'pit')
    s = hurt(s, 'pit')
    expect(s.phase).toBe('lost')
    expect(s.hp).toBe(0)
  })
})

describe('enterGate / resolveGate', () => {
  it('enters a gate then opens it on the correct tone', () => {
    const run = makeRun()
    const gate = TONE_LEVEL.gates[0]
    const inGate = enterGate(run, gate.id)
    expect(inGate.phase).toBe('gate')
    expect(inGate.activeGateId).toBe(gate.id)

    const resolved = resolveGate(inGate, TONE_LEVEL, gate.id, gate.tone)
    expect(resolved.phase).toBe('playing')
    expect(resolved.gates.find((g) => g.id === gate.id)!.open).toBe(true)
  })

  it('a wrong tone costs HP but keeps you at the gate; exhausting HP loses', () => {
    const run = makeRun()
    const gate = TONE_LEVEL.gates[0]
    let s = enterGate(run, gate.id)
    s = resolveGate(s, TONE_LEVEL, gate.id, wrongTone(gate.tone))
    expect(s.phase).toBe('gate')
    expect(s.hp).toBe(PLATFORM_MAX_HP - 1)
    for (let i = 0; i < PLATFORM_MAX_HP && s.phase === 'gate'; i++) {
      s = resolveGate(s, TONE_LEVEL, gate.id, wrongTone(gate.tone))
    }
    expect(s.phase).toBe('lost')
  })

  it('first-try correct opens the gate with full points; a retry is not first-try', () => {
    const run = makeRun()
    const gate = TONE_LEVEL.gates[0]
    let s = enterGate(run, gate.id)
    s = resolveGate(s, TONE_LEVEL, gate.id, wrongTone(gate.tone))
    s = resolveGate(s, TONE_LEVEL, gate.id, gate.tone)
    const st = s.gates.find((g) => g.id === gate.id)!
    expect(st.open).toBe(true)
    expect(st.firstTry).toBe(false)
    expect(st.points).toBeLessThan(10)
  })
})

function wrongTone(t: Tone): Tone {
  return ((t % 4) + 1) as Tone
}

describe('reachFlag', () => {
  it('cannot win while a gate is still closed', () => {
    const run = makeRun()
    const notAll = reachFlag(run, TONE_LEVEL)
    expect(notAll.phase).toBe('playing')
  })

  it('wins once every gate is open', () => {
    let run = makeRun()
    for (const g of TONE_LEVEL.gates) {
      run = enterGate(run, g.id)
      run = resolveGate(run, TONE_LEVEL, g.id, g.tone)
    }
    const won = reachFlag(run, TONE_LEVEL)
    expect(won.phase).toBe('won')
  })
})

describe('platformSummary', () => {
  it('scores gate points plus collected coins', () => {
    let run = makeRun()
    run = collectCoin(run, TONE_LEVEL.coins[0].id)
    for (const g of TONE_LEVEL.gates) {
      run = enterGate(run, g.id)
      run = resolveGate(run, TONE_LEVEL, g.id, g.tone)
    }
    const summary = platformSummary(run, { mode: 1, count: TONE_LEVEL.gates.length, filter: 'all' })
    const expectedGate = run.gates.reduce((n, g) => n + g.points, 0)
    expect(summary.score).toBe(expectedGate + run.coinsCollected.length * COIN_POINTS)
    expect(summary.coins).toBe(run.coinsCollected.length)
    expect(summary.results.length).toBe(TONE_LEVEL.gates.length)
  })
})

describe('coin goal helper', () => {
  it('TONE_COIN_GOAL is a sane target within the level', () => {
    expect(TONE_COIN_GOAL).toBeGreaterThan(0)
    expect(TONE_COIN_GOAL).toBeLessThanOrEqual(TONE_LEVEL.coins.length)
  })
})
