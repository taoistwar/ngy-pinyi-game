import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Attempt } from './progress'
import {
  BADGES,
  CASE_BADGES,
  addBadges,
  addPerfectRound,
  addScore,
  appendAttempts,
  caseBadgeId,
  equipGear,
  gearStats,
  isDailyDone,
  loadProgress,
  markDailyDone,
  recordCaseStars,
  resetProgress,
  saveProgress,
  todayKey
} from './progress'

const STORAGE_KEY = 'tone-detective-v1'

function createStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, String(value))
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
    clear: () => data.clear(),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size
    }
  }
}

function attempt(index: number): Attempt {
  return {
    ts: index,
    level: 1,
    syllableId: `s_${index}`,
    base: 'ma',
    initial: 'm',
    final: 'a',
    tone: 1,
    chosenTone: 1,
    correctFirstTry: true,
    hintUsed: false
  }
}

function empty() {
  return {
    attempts: [],
    badges: [],
    dailyCount: 0,
    lastDaily: null,
    caseStars: {},
    score: 0,
    dailyStreak: 0,
    perfectRounds: 0,
    equipped: { glasses: 'glasses_round', lens: 'lens_wood' }
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('todayKey', () => {
  it('formats local dates with zero padding', () => {
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(todayKey(new Date(2026, 10, 25))).toBe('2026-11-25')
  })
})

describe('loadProgress', () => {
  it('returns empty progress when nothing is stored', () => {
    expect(loadProgress()).toEqual(empty())
  })

  it('returns empty progress for corrupt json', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadProgress()).toEqual(empty())
  })

  it('replaces invalid field types with defaults', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        attempts: 'nope',
        badges: {},
        dailyCount: '5',
        lastDaily: 3,
        caseStars: 'nope',
        score: '5'
      })
    )
    expect(loadProgress()).toEqual(empty())
  })

  it('keeps at most 5000 attempts', () => {
    const attempts = Array.from({ length: 5001 }, (_, index) => attempt(index))
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...empty(), attempts }))

    const loaded = loadProgress()
    expect(loaded.attempts).toHaveLength(5000)
    expect(loaded.attempts[0].ts).toBe(1)
  })
})

describe('saveProgress', () => {
  it('round-trips progress', () => {
    const value = {
      ...empty(),
      attempts: [attempt(1)],
      badges: ['first_case'],
      dailyCount: 2,
      lastDaily: '2026-11-05'
    }
    saveProgress(value)

    expect(loadProgress()).toEqual(value)
  })

  it('trims attempts to 5000 before storing', () => {
    const attempts = Array.from({ length: 5001 }, (_, index) => attempt(index))
    saveProgress({ ...empty(), attempts })

    expect(loadProgress().attempts).toHaveLength(5000)
  })

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded')
    })

    expect(() => saveProgress(empty())).not.toThrow()
  })
})

describe('score', () => {
  it('accumulates earned points', () => {
    expect(addScore(empty(), 10).score).toBe(10)
    expect(addScore(addScore(empty(), 10), 5).score).toBe(15)
  })

  it('ignores invalid point values', () => {
    expect(addScore(empty(), -10).score).toBe(0)
    expect(addScore(empty(), 2.5).score).toBe(0)
    expect(addScore(empty(), Number.NaN).score).toBe(0)
  })

  it('round-trips the score through storage', () => {
    saveProgress(addScore(empty(), 25))

    expect(loadProgress().score).toBe(25)
  })
})

describe('appendAttempts', () => {
  it('appends and keeps the newest 5000', () => {
    const base = { ...empty(), attempts: [attempt(1)] }
    const added = appendAttempts(base, Array.from({ length: 5001 }, (_, index) => attempt(index + 2)))

    expect(added.attempts).toHaveLength(5000)
    expect(added.attempts[0].ts).toBe(3)
    expect(base.attempts).toHaveLength(1)
  })
})

describe('badges and daily progress', () => {
  it('adds badges without duplicates', () => {
    const once = addBadges(empty(), ['first_case', 'tone_10'])
    const twice = addBadges(once, ['tone_10', 'daily_3'])

    expect(twice.badges).toEqual(['first_case', 'tone_10', 'daily_3'])
  })

  it('marks today as done and increments the counter', () => {
    const done = markDailyDone(empty())

    expect(done.dailyCount).toBe(1)
    expect(done.lastDaily).toBe(todayKey())
    expect(isDailyDone(done)).toBe(true)
    expect(isDailyDone({ ...done, lastDaily: '2000-01-01' })).toBe(false)
  })
})

describe('streak and gear goals', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 9, 12))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('extends the streak when yesterday was also done', () => {
    const done = markDailyDone({ ...empty(), dailyStreak: 3, lastDaily: '2026-11-08' })

    expect(done.dailyStreak).toBe(4)
    expect(done.dailyCount).toBe(1)
  })

  it('restarts the streak after a missed day', () => {
    expect(markDailyDone({ ...empty(), dailyStreak: 9, lastDaily: '2026-11-05' }).dailyStreak).toBe(1)
  })

  it('keeps today streak when the daily case is opened twice', () => {
    const once = markDailyDone({ ...empty(), lastDaily: '2026-11-08', dailyStreak: 2 })
    expect(once.dailyStreak).toBe(3)
    expect(markDailyDone(once).dailyStreak).toBe(3)
  })

  it('counts perfect rounds', () => {
    expect(addPerfectRound(empty()).perfectRounds).toBe(1)
    expect(addPerfectRound({ ...empty(), perfectRounds: 4 }).perfectRounds).toBe(5)
    expect(markDailyDone(empty()).perfectRounds).toBe(0)
  })

  it('summarises the stats gear is gated on', () => {
    const progress = {
      ...empty(),
      badges: ['first_case', 'case1_clear', 'case2_clear'],
      dailyStreak: 2,
      perfectRounds: 4,
      caseStars: { case1: 3, case2: 1 }
    }

    expect(gearStats(progress)).toEqual({
      badges: 3,
      streak: 2,
      perfectRounds: 4,
      casesCleared: 2
    })
  })

  it('equips only unlocked gear', () => {
    const locked = equipGear(empty(), 'glasses', 'glasses_gold')
    expect(locked.equipped).toEqual({ glasses: 'glasses_round', lens: 'lens_wood' })

    const withStreak = { ...empty(), dailyStreak: 3 }
    expect(equipGear(withStreak, 'glasses', 'glasses_square').equipped.glasses).toBe('glasses_square')
    expect(equipGear(withStreak, 'glasses', 'lens_brass').equipped.glasses).toBe('glasses_round')
    expect(equipGear(withStreak, 'lens', 'lens_wood').equipped).toEqual({
      glasses: 'glasses_round',
      lens: 'lens_wood'
    })
  })

  it('round-trips streak, perfect rounds and equipped gear through storage', () => {
    const value = markDailyDone({
      ...empty(),
      dailyStreak: 3,
      perfectRounds: 2,
      lastDaily: '2026-11-08'
    })
    saveProgress(value)

    expect(loadProgress()).toEqual(value)
  })

  it('fills gear fields for older saves and drops unknown equipped ids', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        attempts: [],
        badges: [],
        dailyCount: 5,
        lastDaily: '2026-11-09',
        caseStars: {},
        score: 30,
        dailyStreak: 'many',
        perfectRounds: -3,
        equipped: { glasses: 'glasses_invisible', lens: 'lens_brass' }
      })
    )

    expect(loadProgress()).toEqual({
      ...empty(),
      dailyCount: 5,
      lastDaily: '2026-11-09',
      score: 30,
      dailyStreak: 0,
      perfectRounds: 0,
      equipped: { glasses: 'glasses_round', lens: 'lens_brass' }
    })
  })
})

describe('case stars', () => {
  it('records the best star count per case', () => {
    const once = recordCaseStars(empty(), 'case1', 2)

    expect(once.caseStars).toEqual({ case1: 2 })
    expect(recordCaseStars(once, 'case1', 3).caseStars.case1).toBe(3)
    expect(recordCaseStars(once, 'case1', 1).caseStars.case1).toBe(2)
    expect(recordCaseStars(once, 'case2', 1).caseStars).toEqual({ case1: 2, case2: 1 })
  })

  it('ignores out-of-range star counts', () => {
    expect(recordCaseStars(empty(), 'case1', 0).caseStars).toEqual({})
    expect(recordCaseStars(empty(), 'case1', 4).caseStars).toEqual({})
  })

  it('round-trips case stars through storage', () => {
    saveProgress(recordCaseStars(empty(), 'case2', 2))

    expect(loadProgress().caseStars).toEqual({ case2: 2 })
  })

  it('fills missing case stars for older saves', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ attempts: [], badges: [], dailyCount: 0, lastDaily: null })
    )

    expect(loadProgress()).toEqual(empty())
  })
})

describe('case badges', () => {
  it('defines one badge for each case on top of the achievements', () => {
    expect(CASE_BADGES.map((badge) => badge.id)).toEqual([
      'case1_clear',
      'case2_clear',
      'case3_clear',
      'case4_clear',
      'case5_clear',
      'case6_clear',
      'special_a_clear',
      'special_b_clear',
      'special_c_clear'
    ])
    expect(caseBadgeId('special_a')).toBe('special_a_clear')
    expect(BADGES).toHaveLength(14)
    expect(BADGES.slice(0, 5).map((badge) => badge.id)).toEqual([
      'first_case',
      'three_star',
      'tone_10',
      'daily_3',
      'spell_10'
    ])
  })

  it('backfills case badges from saved stars', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...empty(),
        badges: ['first_case'],
        caseStars: { case1: 2, case3: 1 }
      })
    )

    const loaded = loadProgress()

    expect(loaded.badges).toEqual(['first_case', 'case1_clear', 'case3_clear'])
    expect(loaded.badges).not.toContain('case2_clear')
  })

  it('does not backfill badges for cases without stars', () => {
    expect(loadProgress().badges).toEqual([])
  })
})

describe('resetProgress', () => {
  it('removes stored progress', () => {
    saveProgress({ ...empty(), attempts: [attempt(1)] })
    resetProgress()

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(loadProgress()).toEqual(empty())
  })
})
