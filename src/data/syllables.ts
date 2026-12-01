import { markTone } from '../game/tone'
import { NONEXISTENT_TONE_SYLLABLE_IDS } from './nonexistent-tone-syllables'

export type Syllable = {
  id: string
  base: string
  pinyin: string
  tone: 1 | 2 | 3 | 4
  initial: string
  final: string
  writtenFinal: string
  medial: string
  finalPart: string
  zeroInitial: boolean
  whole: boolean
  triple: boolean
  umlaut: boolean
  group: 'simple' | 'compound' | 'nasal' | 'triple' | 'whole'
}

export const INITIALS = [
  'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
  'g', 'k', 'h', 'j', 'q', 'x',
  'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'
] as const

export const FINALS = [
  'a', 'o', 'e', 'i', 'u', 'ü',
  'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er',
  'an', 'en', 'in', 'un', 'ün',
  'ang', 'eng', 'ing', 'ong'
] as const

export const WHOLE_SYLLABLES = [
  'zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si',
  'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'
]

const SIMPLE_FINALS = ['a', 'o', 'e', 'i', 'u', 'ü']
const COMPOUND_FINALS = ['ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'iong']
const NASAL_FINALS = ['an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong']
const TRIPLE_FINALS = ['ia', 'ua', 'uo', 'üan', 'ian', 'iang', 'iao', 'uai', 'uan', 'uang']

// 每个声母对应的全部有效音节（不含声调），按标准拼音表整理
const VALID_SYLLABLES: Record<string, string[]> = {
  '': ['a', 'ai', 'an', 'ang', 'ao', 'e', 'ei', 'en', 'eng', 'er', 'o', 'ou'],
  b: ['ba', 'bai', 'ban', 'bang', 'bao', 'bei', 'ben', 'beng', 'bi', 'bian', 'biao', 'bie', 'bin', 'bing', 'bo', 'bu'],
  p: ['pa', 'pai', 'pan', 'pang', 'pao', 'pei', 'pen', 'peng', 'pi', 'pian', 'piao', 'pie', 'pin', 'ping', 'po', 'pou', 'pu'],
  m: ['ma', 'mai', 'man', 'mang', 'mao', 'me', 'mei', 'men', 'meng', 'mi', 'mian', 'miao', 'mie', 'min', 'ming', 'miu', 'mo', 'mou', 'mu'],
  f: ['fa', 'fan', 'fang', 'fei', 'fen', 'feng', 'fo', 'fou', 'fu'],
  d: ['da', 'dai', 'dan', 'dang', 'dao', 'de', 'dei', 'deng', 'di', 'dian', 'diao', 'die', 'ding', 'diu', 'dong', 'dou', 'du', 'duan', 'dui', 'dun', 'duo'],
  t: ['ta', 'tai', 'tan', 'tang', 'tao', 'te', 'teng', 'ti', 'tian', 'tiao', 'tie', 'ting', 'tong', 'tou', 'tu', 'tuan', 'tui', 'tun', 'tuo'],
  n: ['na', 'nai', 'nan', 'nang', 'nao', 'ne', 'nei', 'nen', 'neng', 'ni', 'nian', 'niang', 'niao', 'nie', 'nin', 'ning', 'niu', 'nong', 'nou', 'nu', 'nuan', 'nuo', 'nü', 'nüe'],
  l: ['la', 'lai', 'lan', 'lang', 'lao', 'le', 'lei', 'leng', 'li', 'lian', 'liang', 'liao', 'lie', 'lin', 'ling', 'liu', 'long', 'lou', 'lu', 'luan', 'lun', 'luo', 'lü', 'lüe'],
  g: ['ga', 'gai', 'gan', 'gang', 'gao', 'ge', 'gei', 'gen', 'geng', 'gong', 'gou', 'gu', 'gua', 'guai', 'guan', 'guang', 'gui', 'gun', 'guo'],
  k: ['ka', 'kai', 'kan', 'kang', 'kao', 'ke', 'ken', 'keng', 'kong', 'kou', 'ku', 'kua', 'kuai', 'kuan', 'kuang', 'kui', 'kun', 'kuo'],
  h: ['ha', 'hai', 'han', 'hang', 'hao', 'he', 'hei', 'hen', 'heng', 'hong', 'hou', 'hu', 'hua', 'huai', 'huan', 'huang', 'hui', 'hun', 'huo'],
  j: ['ji', 'jia', 'jian', 'jiang', 'jiao', 'jie', 'jin', 'jing', 'jiong', 'jiu', 'ju', 'juan', 'jue', 'jun'],
  q: ['qi', 'qia', 'qian', 'qiang', 'qiao', 'qie', 'qin', 'qing', 'qiong', 'qiu', 'qu', 'quan', 'que', 'qun'],
  x: ['xi', 'xia', 'xian', 'xiang', 'xiao', 'xie', 'xin', 'xing', 'xiong', 'xiu', 'xu', 'xuan', 'xue', 'xun'],
  zh: ['zha', 'zhai', 'zhan', 'zhang', 'zhao', 'zhe', 'zhen', 'zheng', 'zhi', 'zhong', 'zhou', 'zhu', 'zhua', 'zhuai', 'zhuan', 'zhuang', 'zhui', 'zhun', 'zhuo'],
  ch: ['cha', 'chai', 'chan', 'chang', 'chao', 'che', 'chen', 'cheng', 'chi', 'chong', 'chou', 'chu', 'chua', 'chuai', 'chuan', 'chuang', 'chui', 'chun', 'chuo'],
  sh: ['sha', 'shai', 'shan', 'shang', 'shao', 'she', 'shei', 'shen', 'sheng', 'shi', 'shou', 'shu', 'shua', 'shuai', 'shuan', 'shuang', 'shui', 'shun', 'shuo'],
  r: ['ran', 'rang', 'rao', 're', 'ren', 'reng', 'ri', 'rong', 'rou', 'ru', 'ruan', 'rui', 'run', 'ruo'],
  z: ['za', 'zai', 'zan', 'zang', 'zao', 'ze', 'zei', 'zen', 'zeng', 'zi', 'zong', 'zou', 'zu', 'zuan', 'zui', 'zun', 'zuo'],
  c: ['ca', 'cai', 'can', 'cang', 'cao', 'ce', 'cen', 'ceng', 'ci', 'cong', 'cou', 'cu', 'cuan', 'cui', 'cun', 'cuo'],
  s: ['sa', 'sai', 'san', 'sang', 'sao', 'se', 'sen', 'seng', 'si', 'song', 'sou', 'su', 'suan', 'sui', 'sun', 'suo'],
  y: ['ya', 'yan', 'yang', 'yao', 'ye', 'yi', 'yin', 'ying', 'yong', 'you', 'yu', 'yuan', 'yue', 'yun'],
  w: ['wa', 'wai', 'wan', 'wang', 'wei', 'wen', 'weng', 'wo', 'wu']
}

const WHOLE_SET = new Set(WHOLE_SYLLABLES)
const TWO_LETTER_INITIALS = ['zh', 'ch', 'sh']

function splitInitial(base: string): string {
  for (const initial of TWO_LETTER_INITIALS) {
    if (base.startsWith(initial)) return initial
  }
  const first = base[0]
  if ('bpmfdtnlgkhjqxrzcsyw'.includes(first)) return first
  return ''
}

function buildSyllable(base: string, tone: 1 | 2 | 3 | 4): Syllable {
  const initial = splitInitial(base)
  const rest = base.slice(initial.length)

  let final = rest
  let umlaut = false

  if (['j', 'q', 'x'].includes(initial)) {
    if (rest === 'u') {
      final = 'ü'
      umlaut = true
    } else if (rest === 'ue') {
      final = 'üe'
      umlaut = true
    } else if (rest === 'uan') {
      final = 'üan'
      umlaut = true
    } else if (rest === 'un') {
      final = 'ün'
      umlaut = true
    }
  } else if (initial === 'y') {
    // y 音节按“声母 + 韵母”处理：ya = y + a，yan = y + an
    if (['u', 'ue', 'uan', 'un'].includes(rest)) umlaut = true
  }

  const triple = Boolean(initial) && TRIPLE_FINALS.includes(final)
  const medial = triple ? final[0] : ''
  const finalPart = triple ? final.slice(1) : final
  const whole = WHOLE_SET.has(base)

  let group: Syllable['group']
  if (whole) group = 'whole'
  else if (triple) group = 'triple'
  else if (SIMPLE_FINALS.includes(final)) group = 'simple'
  else if (COMPOUND_FINALS.includes(final)) group = 'compound'
  else if (NASAL_FINALS.includes(final)) group = 'nasal'
  else group = 'compound'

  return {
    id: `${initial || 'zero'}_${final.replace(/ü/g, 'v')}_${tone}`,
    base,
    pinyin: markTone(base, tone),
    tone,
    initial,
    final,
    writtenFinal: rest,
    medial,
    finalPart,
    zeroInitial: initial === '',
    whole,
    triple,
    umlaut,
    group
  }
}

// 现代标准汉语里并不存在的「声母 + 韵母 + 声调」组合，不应进入题库
// （出题、自适应、打地鼠干扰牌、补弱项都会抽到它们）。按音节 id 精确剔除，
// 只删指定声调，同 base 的合法声调保留：
// - ruō（r_uo_1）：若/弱都读 ruò，普通话没有 ruō
// - diú（d_iu_2）：丢读 diū，普通话没有 diú
// 2026-11-10 用户确认删除这两个（syllables 402 base 不变，带调音节 1608 → 1606）。
// 2026-11-30 起再加一条通用规则：**字典里没有任何汉字读它**的组合也一律剔除
// （用户指出 dián、zē 这类音节出现在题目里却放不出声音）。名单在
// `nonexistent-tone-syllables.ts`，由 CJK 基本区逐字取读音反查得到，1606 → 1321。
const EXCLUDED_TONE_SYLLABLE_IDS = new Set(['r_uo_1', 'd_iu_2'])

export const SYLLABLES: Syllable[] = Object.values(VALID_SYLLABLES)
  .flat()
  .flatMap((base) => ([1, 2, 3, 4] as const).map((tone) => buildSyllable(base, tone)))
  .filter((syllable) => !EXCLUDED_TONE_SYLLABLE_IDS.has(syllable.id))
  .filter((syllable) => !NONEXISTENT_TONE_SYLLABLE_IDS.has(syllable.id))

export const SYLLABLE_BY_ID = new Map(SYLLABLES.map((s) => [s.id, s]))

export const BY_BASE = new Map<string, Syllable[]>()
for (const syllable of SYLLABLES) {
  const group = BY_BASE.get(syllable.base)
  if (group) group.push(syllable)
  else BY_BASE.set(syllable.base, [syllable])
}
for (const group of BY_BASE.values()) group.sort((a, b) => a.tone - b.tone)

export const BASES = Array.from(BY_BASE.keys())

export const INITIAL_OPTIONS = ['', ...INITIALS] as string[]

const finalSet = new Set<string>()
const tripleFinalSet = new Set<string>()
for (const syllable of SYLLABLES) {
  if (syllable.whole) continue
  if (syllable.triple) tripleFinalSet.add(syllable.finalPart)
  else finalSet.add(syllable.final)
}

export const FINAL_OPTIONS = Array.from(finalSet)
export const TRIPLE_FINAL_OPTIONS = Array.from(tripleFinalSet)
export const MEDIAL_OPTIONS = ['i', 'u', 'ü']

export const WHOLE_BASES = WHOLE_SYLLABLES.slice()

export const COVERAGE = {
  initials: INITIALS.length,
  finals: FINALS.length,
  bases: BASES.length,
  syllables: SYLLABLES.length
}

export function syllablesForGroup(group: string): Syllable[] {
  if (group === 'all') return SYLLABLES
  return SYLLABLES.filter((s) => s.group === group)
}

export function displayFinal(final: string): string {
  return final
}
