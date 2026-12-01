import { afterEach, describe, expect, it, vi } from 'vitest'
import { WHOLE_SYLLABLES } from '../data/syllables'
import { emptyProgress, type Attempt, type Progress } from './progress'
import { buildRound, buildSpellQuestion, type SpellQuestion, type ToneQuestion } from './adaptive'

function progress(attempts: Attempt[] = []): Progress {
  return { ...emptyProgress(), attempts }
}

function attempt(overrides: Partial<Attempt>): Attempt {
  return {
    ts: 0,
    level: 1,
    syllableId: 'x',
    base: 'x',
    initial: 'x',
    final: 'x',
    tone: 1,
    chosenTone: 1,
    correctFirstTry: true,
    hintUsed: false,
    ...overrides
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('buildRound filters', () => {
  it('builds tone questions from whole syllables only', () => {
    const questions = buildRound({ mode: 1, count: 16, filter: 'whole' }, progress())
    const tones = questions as ToneQuestion[]

    expect(tones).toHaveLength(16)
    expect(new Set(tones.map((question) => question.target.base))).toEqual(
      new Set(WHOLE_SYLLABLES)
    )
    for (const question of tones) {
      expect(question.kind).toBe('tone')
      expect(question.target.whole).toBe(true)
      // 选项只来自该 base 实际存在的声调（如 ri 只剩 rì、si 只剩 sī/sǐ/sì），
      // 所以不再恒等于 [1,2,3,4]：升序、含目标声调、同 base 即可。
      const optionTones = question.options.map((option) => option.tone)
      expect(optionTones).toEqual([...optionTones].sort((a, b) => a - b))
      expect(optionTones).toContain(question.target.tone)
      expect(question.options.every((option) => option.base === question.target.base)).toBe(true)
    }
  })

  it('builds triple spelling questions with medial options', () => {
    const questions = buildRound({ mode: 3, count: 8, filter: 'triple' }, progress())
    const spells = questions as SpellQuestion[]

    expect(spells).toHaveLength(8)
    expect(new Set(spells.map((question) => question.target.base)).size).toBe(8)
    for (const question of spells) {
      expect(question.kind).toBe('spell')
      expect(question.target.triple).toBe(true)
      expect(question.initialOptions).toContain(question.target.initial)
      expect(question.finalOptions).toContain(question.target.finalPart)
      expect(question.medialOptions?.slice().sort()).toEqual(['i', 'u', 'ü'].sort())
      expect(question.toneOptions).toEqual([1, 2, 3, 4])
    }
  })

  it('uses whole cards for whole spelling questions', () => {
    const questions = buildRound({ mode: 3, count: 8, filter: 'whole' }, progress())
    const spells = questions as SpellQuestion[]

    for (const question of spells) {
      expect(question.target.whole).toBe(true)
      expect(question.wholeOptions).toHaveLength(4)
      expect(question.wholeOptions).toContain(question.target.base)
      expect(question.initialOptions).toBeUndefined()
    }
  })

  it('builds eight unique word questions', () => {
    const questions = buildRound({ mode: 2, count: 8, filter: 'all' }, progress())

    expect(questions).toHaveLength(8)
    expect(new Set(questions.map((question) => question.kind === 'word' && question.word.id)).size).toBe(8)
    expect(questions.every((question) => question.kind === 'word')).toBe(true)
  })
})

describe('hard mode spelling distractors', () => {
  it('adds a confusable initial next to the correct one', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    const question = buildSpellQuestion('na', progress(), 'hard')
    const options = question.initialOptions ?? []

    expect(options).toContain('n')
    expect(options.length).toBeGreaterThanOrEqual(2)
    expect(options).toContain('l')
    expect(new Set(options).size).toBe(4)
  })

  it('keeps four unique initials when no confusable pair exists', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)

    const question = buildSpellQuestion('ma', progress(), 'hard')
    const options = question.initialOptions ?? []

    expect(options).toContain('m')
    expect(new Set(options).size).toBe(4)
  })

  it('adds the confusable initial for triple syllables too', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3)

    const question = buildSpellQuestion('guang', progress(), 'hard')
    const options = question.initialOptions ?? []

    expect(options).toContain('g')
    expect(options).toContain('k')
    expect(new Set(options).size).toBe(4)
  })
})

describe('case rounds', () => {
  it('draws from the case pool and ignores the selected filter', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const questions = buildRound(
      { mode: 1, count: 12, filter: 'whole', caseId: 'case1' },
      progress()
    ) as ToneQuestion[]

    expect(questions).toHaveLength(12)
    for (const question of questions) {
      expect(['a', 'o', 'e', 'i', 'u', 'ü']).toContain(question.target.final)
      expect(question.target.whole).toBe(false)
    }
  })

  it('keeps case 2 questions inside its initial group', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2)

    const questions = buildRound(
      { mode: 1, count: 10, filter: 'all', caseId: 'case2' },
      progress()
    ) as ToneQuestion[]

    for (const question of questions) {
      expect(['b', 'p', 'm', 'f', 'd', 't', 'n', 'l']).toContain(question.target.initial)
    }
  })

  it('uses whole syllables for special B', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.4)

    const questions = buildRound(
      { mode: 1, count: 10, filter: 'all', caseId: 'special_b' },
      progress()
    ) as ToneQuestion[]

    expect(questions).toHaveLength(10)
    expect(questions.every((question) => question.target.whole)).toBe(true)
  })

  it('builds spelling questions for zero initials and triples in special C', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.6)

    const questions = buildRound(
      { mode: 3, count: 8, filter: 'all', caseId: 'special_c' },
      progress()
    ) as SpellQuestion[]

    expect(questions).toHaveLength(8)
    for (const question of questions) {
      expect(question.target.zeroInitial || question.target.triple).toBe(true)
      expect(question.target.whole).toBe(false)
    }
  })
})

describe('adaptive sampling', () => {
  it('includes every unseen base while the fresh quota lasts', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const seen = WHOLE_SYLLABLES.filter((base) => base !== 'yin' && base !== 'wu')
    const history = seen.map((base) => attempt({ base }))

    const questions = buildRound({ mode: 1, count: 4, filter: 'whole' }, progress(history))
    const bases = questions.map((question) => (question as ToneQuestion).target.base)

    expect(bases).toContain('yin')
    expect(bases).toContain('wu')
    expect(new Set(bases).size).toBe(4)
  })

  it('weights a repeatedly wrong tone higher than unseen tones', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const baseline = buildRound({ mode: 1, count: 16, filter: 'whole' }, progress())
    const baselineTarget = (baseline as ToneQuestion[]).find(
      (question) => question.target.base === 'yin'
    )?.target
    expect(baselineTarget?.tone).toBe(2)

    const history = [
      attempt({
        base: 'yin',
        syllableId: 'y_in_1',
        tone: 1,
        chosenTone: 2,
        correctFirstTry: false
      })
    ]
    const trained = buildRound({ mode: 1, count: 16, filter: 'whole' }, progress(history))
    const trainedTarget = (trained as ToneQuestion[]).find(
      (question) => question.target.base === 'yin'
    )?.target
    expect(trainedTarget?.tone).toBe(1)
  })
})
