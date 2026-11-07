import { BASES, BY_BASE, type Syllable } from '../data/syllables'

export type CaseId =
  | 'case1'
  | 'case2'
  | 'case3'
  | 'case4'
  | 'case5'
  | 'case6'
  | 'special_a'
  | 'special_b'
  | 'special_c'

export type CaseDef = {
  id: CaseId
  code: string
  title: string
  desc: string
  kind: 'main' | 'special'
  mode: 1 | 2 | 3
  count: number
  requires?: CaseId
  match: (syllable: Syllable) => boolean
}

const SIMPLE_FINALS = new Set(['a', 'o', 'e', 'i', 'u', 'ü'])

const COMPOUND_FINALS = new Set([
  'ai',
  'ei',
  'ui',
  'ao',
  'ou',
  'iu',
  'ie',
  'üe',
  'er',
  'ia',
  'ua',
  'uo',
  'iao',
  'uai'
])

const NASAL_FINALS = new Set([
  'an',
  'en',
  'in',
  'un',
  'ün',
  'ang',
  'eng',
  'ing',
  'ong',
  'iong',
  'ian',
  'iang',
  'üan',
  'uan',
  'uang'
])

const INITIAL_GROUP_1 = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l']
const INITIAL_GROUP_2 = ['g', 'k', 'h', 'j', 'q', 'x']
const INITIAL_GROUP_3 = ['zh', 'ch', 'sh', 'r', 'z', 'c', 's']

function simpleInitial(initials: string[]) {
  return (syllable: Syllable) =>
    !syllable.whole && SIMPLE_FINALS.has(syllable.final) && initials.includes(syllable.initial)
}

export const CASES: CaseDef[] = [
  {
    id: 'case1',
    code: '案件 1',
    title: '单韵母与四声',
    desc: 'a o e i u ü',
    kind: 'main',
    mode: 1,
    count: 10,
    match: (syllable) => !syllable.whole && SIMPLE_FINALS.has(syllable.final)
  },
  {
    id: 'case2',
    code: '案件 2',
    title: '声母第一组',
    desc: 'b p m f d t n l',
    kind: 'main',
    mode: 1,
    count: 10,
    requires: 'case1',
    match: simpleInitial(INITIAL_GROUP_1)
  },
  {
    id: 'case3',
    code: '案件 3',
    title: '声母第二组',
    desc: 'g k h j q x',
    kind: 'main',
    mode: 1,
    count: 10,
    requires: 'case2',
    match: simpleInitial(INITIAL_GROUP_2)
  },
  {
    id: 'case4',
    code: '案件 4',
    title: '平翘舌与平舌音',
    desc: 'zh ch sh r z c s',
    kind: 'main',
    mode: 1,
    count: 10,
    requires: 'case3',
    match: simpleInitial(INITIAL_GROUP_3)
  },
  {
    id: 'case5',
    code: '案件 5',
    title: '复韵母',
    desc: 'ai ei ui ao ou iu ie üe er',
    kind: 'main',
    mode: 1,
    count: 10,
    requires: 'case4',
    match: (syllable) => !syllable.whole && COMPOUND_FINALS.has(syllable.final)
  },
  {
    id: 'case6',
    code: '案件 6',
    title: '鼻韵母',
    desc: 'an en in un ün ang eng ing ong',
    kind: 'main',
    mode: 1,
    count: 10,
    requires: 'case5',
    match: (syllable) => !syllable.whole && NASAL_FINALS.has(syllable.final)
  },
  {
    id: 'special_a',
    code: '专项 A',
    title: '声调易混',
    desc: '二声 ↔ 三声 · 一声 ↔ 四声',
    kind: 'special',
    mode: 1,
    count: 10,
    requires: 'case4',
    match: (syllable) => !syllable.whole
  },
  {
    id: 'special_b',
    code: '专项 B',
    title: '整体认读',
    desc: 'zhi chi shi ri zi ci si yi wu yu …',
    kind: 'special',
    mode: 1,
    count: 10,
    requires: 'case2',
    match: (syllable) => syllable.whole
  },
  {
    id: 'special_c',
    code: '专项 C',
    title: '零声母与三拼',
    desc: 'j-i-a · 无声母音节',
    kind: 'special',
    mode: 3,
    count: 8,
    requires: 'case6',
    match: (syllable) => !syllable.whole && (syllable.zeroInitial || syllable.triple)
  }
]

export const CASE_BY_ID = new Map<CaseId, CaseDef>(CASES.map((item) => [item.id, item]))

const POOLS = new Map<CaseId, string[]>()
for (const item of CASES) {
  POOLS.set(
    item.id,
    BASES.filter((base) => {
      const syllable = BY_BASE.get(base)?.[0]
      return syllable ? item.match(syllable) : false
    })
  )
}

export function caseBases(id: CaseId): string[] {
  return POOLS.get(id) ?? []
}

export function isCaseUnlocked(id: CaseId, stars: Record<string, number>): boolean {
  const item = CASE_BY_ID.get(id)
  if (!item) return false
  if (!item.requires) return true
  return (stars[item.requires] ?? 0) >= 1
}
