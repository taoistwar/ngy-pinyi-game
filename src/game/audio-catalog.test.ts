import manifest from '../../public/audio/manifest.json'
import { describe, expect, it } from 'vitest'
import { buildAudioCatalog } from './audio-catalog'

describe('buildAudioCatalog', () => {
  it('groups syllables by initial (zero first) and collects words into one group', () => {
    const catalog = buildAudioCatalog(['m_a_2.mp3', 'b_a_1.mp3', 'zero_a_1.mp3', 'word_mama.mp3'])
    expect(catalog.groups.map((group) => group.id)).toEqual(['zero', 'b', 'm', 'words'])
    expect(catalog.groups.find((group) => group.id === 'zero')!.items.map((item) => item.key)).toEqual(['zero_a_1'])
    expect(catalog.total).toBe(4)
  })

  it('orders initial groups by pinyin-table order, not by input order', () => {
    const catalog = buildAudioCatalog(['z_i_4.mp3', 'b_a_1.mp3', 'm_a_1.mp3', 'zero_a_1.mp3', 'zh_e_4.mp3'])
    expect(catalog.groups.map((group) => group.id)).toEqual(['zero', 'b', 'm', 'zh', 'z'])
  })

  it('sorts items inside a group by base then tone and keeps marked-pinyin display text', () => {
    const catalog = buildAudioCatalog(['m_a_4.mp3', 'm_a_1.mp3', 'm_a_2.mp3'])
    const items = catalog.groups.find((group) => group.id === 'm')!.items
    expect(items.map((item) => item.key)).toEqual(['m_a_1', 'm_a_2', 'm_a_4'])
    expect(items.find((item) => item.key === 'm_a_2')!.text).toBe('má')
    expect(items.find((item) => item.key === 'm_a_2')!.sub).toBe('第二声')
    expect(items.find((item) => item.key === 'm_a_2')!.syllable?.id).toBe('m_a_2')
  })

  it('carries word text and pinyin in the words group', () => {
    const catalog = buildAudioCatalog(['word_mama.mp3'])
    const item = catalog.groups.find((group) => group.id === 'words')!.items[0]
    expect(item.key).toBe('word_mama')
    expect(item.word?.id).toBe('mama')
    expect(item.word?.audioId).toBe('word_mama')
    expect(item.text).toBe('妈妈')
    expect(item.sub).toBe('mā ma')
  })

  it('collects files that match no syllable or word into an "other" group', () => {
    const catalog = buildAudioCatalog(['stray.mp3'])
    expect(catalog.groups.map((group) => group.id)).toEqual(['other'])
    expect(catalog.groups[0].items[0]).toMatchObject({ kind: 'other', key: 'stray', file: 'stray.mp3' })
  })

  it('returns no groups for an empty manifest', () => {
    expect(buildAudioCatalog([])).toEqual({ groups: [], total: 0 })
  })

  it('maps every file in the real manifest to a syllable, word, or other (none unknown)', () => {
    const files = (manifest as { files: string[] }).files
    const catalog = buildAudioCatalog(files)
    const other = catalog.groups.find((group) => group.id === 'other')
    expect(other?.items ?? []).toEqual([])
    expect(catalog.total).toBe(files.length)
  })
})
