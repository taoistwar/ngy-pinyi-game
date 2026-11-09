import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Attempt } from './progress'
import {
  BADGES,
  bumpSession,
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
    equipped: { glasses: 'glasses_round', lens: 'lens_wood' },
    sessions: 0,
    mastery: {}
  }
}

function attemptWith(index: number, extra: Partial<Attempt>): Attempt {
  return { ...attempt(index), ...extra }
}

function masteryEntry(state: 'active' | 'learned') {
  return {
    state,
    firstTrySessions: [],
    lastErrorSession: 1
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

describe('sessions and mastery (个人错项系统 schema)', () => {
  it('emptyProgress defaults sessions to 0 and mastery to {}', () => {
    const loaded = loadProgress()
    expect(loaded.sessions).toBe(0)
    expect(loaded.mastery).toEqual({})
  })

  it('readSessions falls back to 0 for missing or invalid values', () => {
    for (const raw of [null, undefined, 'many', -3, 2.5, {}, [1]]) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...empty(), sessions: raw }))
      expect(loadProgress().sessions).toBe(0)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...empty(), sessions: 7 }))
    expect(loadProgress().sessions).toBe(7)
  })

  it('readMastery normalizes a valid entry and drops corrupt ones', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...empty(),
        mastery: {
          ma_tone_2: masteryEntry('active'),
          corrupt_state: { state: 'weird', firstTrySessions: [], lastErrorSession: 1 },
          corrupt_sessions: {
            state: 'learned',
            firstTrySessions: [3, 1, 2], // 非升序 → 丢弃
            lastErrorSession: 1
          },
          corrupt_number: {
            state: 'active',
            firstTrySessions: [1],
            lastErrorSession: 'nope' // 非 number → 丢弃
          }
        }
      })
    )
    expect(loadProgress().mastery).toEqual({
      ma_tone_2: masteryEntry('active')
    })
  })

  it('readMastery falls back to {} when the field is missing or not an object', () => {
    for (const raw of [undefined, 'nope', null, []]) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...empty(), mastery: raw }))
      expect(loadProgress().mastery).toEqual({})
    }
  })

  it('bumpSession returns a new progress with sessions incremented by 1', () => {
    expect(bumpSession(empty()).sessions).toBe(1)
    expect(bumpSession({ ...empty(), sessions: 4 }).sessions).toBe(5)
    const input = { ...empty(), sessions: 4 }
    bumpSession(input)
    expect(input.sessions).toBe(4) // 不可变
  })

  it('round-trips sessions and mastery through storage', () => {
    const value = {
      ...empty(),
      sessions: 9,
      mastery: { ba_tone_3: { state: 'learned' as const, firstTrySessions: [5, 6, 7], lastErrorSession: 4 } }
    }
    saveProgress(value)
    expect(loadProgress().sessions).toBe(9)
    expect(loadProgress().mastery).toEqual(value.mastery)
  })
})

describe('saveProgress quota degradation (配额降级)', () => {
  it('on QuotaExceeded, trims attempts to minimal and keeps mastery/sessions/equipped, warns', () => {
    const progress = {
      ...empty(),
      sessions: 3,
      attempts: Array.from({ length: 8 }, (_, i) => attemptWith(i + 1, {})),
      mastery: { ma_tone_2: masteryEntry('active') }
    }
    // 第一次 setItem（带完整 8 条 attempts）抛 QuotaExceeded；裁剪后的后续写入成功
    const successfulWrites: string[] = []
    let quotaHits = 0
    vi.spyOn(localStorage, 'setItem').mockImplementation((_key, value) => {
      quotaHits += 1
      if (quotaHits === 1) {
        const err = new Error('quota')
        ;(err as { name?: string }).name = 'QuotaExceededError'
        throw err
      }
      successfulWrites.push(String(value))
    })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(() => saveProgress(progress)).not.toThrow()
    expect(warnSpy).toHaveBeenCalled()
    expect(successfulWrites.length).toBeGreaterThanOrEqual(1)

    const stored = JSON.parse(successfulWrites[successfulWrites.length - 1])
    expect(stored.sessions).toBe(3)
    expect(stored.mastery).toEqual({ ma_tone_2: masteryEntry('active') })
    expect(stored.equipped).toEqual(empty().equipped)
    expect(Array.isArray(stored.attempts)).toBe(true)
    expect(stored.attempts.length).toBeLessThan(progress.attempts.length)
  })

  it('still trims attempts to MAX_ATTEMPTS on a normal save', () => {
    const attempts = Array.from({ length: 5001 }, (_, i) => attemptWith(i, {}))
    saveProgress({ ...empty(), attempts })
    expect(loadProgress().attempts).toHaveLength(5000)
  })
})

describe('resetProgress clears mastery and sessions', () => {
  it('drops the new fields alongside the rest of the save', () => {
    saveProgress({
      ...empty(),
      sessions: 5,
      mastery: { ma_tone_2: masteryEntry('active') }
    })
    resetProgress()
    expect(loadProgress()).toEqual(empty())
  })
})
