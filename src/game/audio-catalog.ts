// 「音频检查」页的分类目录纯逻辑层：把 manifest 里的 mp3 文件名映射回
// 数据层（SYLLABLE_BY_ID / WORDS），按声母分类成可播放清单。
// 叶子模块：不 import audio / progress / screens，播放仍只走 game/audio.ts。
import { INITIALS, SYLLABLE_BY_ID, type Syllable } from '../data/syllables'
import { WORDS, type Word } from '../data/words'

export type CatalogKind = 'syllable' | 'word' | 'other'

export type CatalogItem = {
  kind: CatalogKind
  /** 去掉 .mp3 后缀的完整 key，如 m_a_2 / word_mama */
  key: string
  /** 原始文件名，如 m_a_2.mp3 */
  file: string
  /** 主显示文本：带调拼音（má）或词语（妈妈） */
  text: string
  /** 副显示文本：声调（第二声）或词拼音（mā ma） */
  sub: string
  syllable?: Syllable
  word?: Word
}

export type CatalogGroup = {
  /** zero / b / p / ... / words / other */
  id: string
  label: string
  items: CatalogItem[]
}

export type AudioCatalog = {
  groups: CatalogGroup[]
  total: number
}

const TONE_NAMES = ['第一声', '第二声', '第三声', '第四声']

const GROUP_LABELS: Record<string, string> = {
  zero: '零声母',
  words: '词语',
  other: '其他'
}

const WORD_BY_AUDIO_ID = new Map(WORDS.map((word) => [word.audioId, word] as const))

function push(map: Map<string, CatalogItem[]>, group: string, item: CatalogItem): void {
  const items = map.get(group)
  if (items) items.push(item)
  else map.set(group, [item])
}

/** 组内排序键：音节按 base+声调，其余按 key。 */
function sortKey(item: CatalogItem): string {
  if (item.syllable) return `${item.syllable.base}${item.syllable.tone}`
  return item.key
}

export function buildAudioCatalog(files: string[]): AudioCatalog {
  const byGroup = new Map<string, CatalogItem[]>()

  for (const file of files) {
    const key = file.replace(/\.mp3$/, '')
    const word = WORD_BY_AUDIO_ID.get(key)
    if (word) {
      push(byGroup, 'words', {
        kind: 'word',
        key,
        file,
        text: word.word,
        sub: word.pinyin,
        word
      })
      continue
    }
    const syllable = SYLLABLE_BY_ID.get(key)
    if (syllable) {
      push(byGroup, syllable.initial === '' ? 'zero' : syllable.initial, {
        kind: 'syllable',
        key,
        file,
        text: syllable.pinyin,
        sub: TONE_NAMES[syllable.tone - 1],
        syllable
      })
      continue
    }
    push(byGroup, 'other', { kind: 'other', key, file, text: key, sub: '' })
  }

  // 组顺序：零声母 → 拼音表声母顺序 → 词语 → 其他（只有命中才出现）
  const order = ['zero', ...INITIALS, 'words', 'other']
  const groups: CatalogGroup[] = []
  for (const id of order) {
    const items = byGroup.get(id)
    if (!items) continue
    items.sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.key.localeCompare(b.key))
    groups.push({ id, label: GROUP_LABELS[id] ?? id, items })
  }

  return { groups, total: files.length }
}
