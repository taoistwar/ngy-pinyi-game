import { describe, expect, it } from 'vitest'
import { WORDS } from '../data/words'
import {
  hasAudio,
  selectPlayableWords,
  wordAudioFile,
  wordPinyin,
  type WordCandidate
} from './word-candidates'

const CANDIDATES: WordCandidate[] = [
  { id: 'mama', word: '妈妈', parts: [{ base: 'ma', tone: 1 }, { base: 'ma', tone: 0 }] },
  { id: 'hushi', word: '护士', parts: [{ base: 'hu', tone: 4 }, { base: 'shi', tone: 0 }] },
  { id: 'yinger', word: '婴儿', parts: [{ base: 'ying', tone: 1 }, { base: 'er', tone: 2 }] },
  { id: 'tuzi', word: '兔子', parts: [{ base: 'tu', tone: 4 }, { base: 'zi', tone: 0 }] }
]

describe('word-candidates', () => {
  it('derives the word-level audio file name from the id', () => {
    expect(wordAudioFile(CANDIDATES[0])).toBe('word_mama.mp3')
    expect(wordAudioFile(CANDIDATES[3])).toBe('word_tuzi.mp3')
  })

  it('renders the candidate pinyin with markTone, space separated', () => {
    expect(wordPinyin(CANDIDATES[0])).toBe('mā ma')
    expect(wordPinyin(CANDIDATES[2])).toBe('yīng ér')
  })

  it('selects, in order, only candidates whose audio file exists, capped at count', () => {
    const available = new Set(['word_mama.mp3', 'word_yinger.mp3', 'word_tuzi.mp3'])
    const picked = selectPlayableWords(CANDIDATES, available, 10)
    expect(picked.map((item) => item.id)).toEqual(['mama', 'yinger', 'tuzi'])
  })

  it('skips a candidate whose audio is missing and moves on to the next one', () => {
    // 只缺 hushi 的词级录音，其余都在 → 跳过 hushi，顺序里下一个（yinger）被选上。
    const available = new Set(['word_mama.mp3', 'word_yinger.mp3', 'word_tuzi.mp3'])
    const picked = selectPlayableWords(CANDIDATES, available, 2)
    expect(picked.map((item) => item.id)).toEqual(['mama', 'yinger'])
  })

  it('stops at count even when later candidates are playable', () => {
    const available = new Set(CANDIDATES.map((item) => wordAudioFile(item)))
    const picked = selectPlayableWords(CANDIDATES, available, 1)
    expect(picked.map((item) => item.id)).toEqual(['mama'])
  })

  it('returns an empty list when count is zero', () => {
    const available = new Set(['word_mama.mp3'])
    expect(selectPlayableWords(CANDIDATES, available, 0)).toEqual([])
  })

  it('returns nothing when no candidate audio exists', () => {
    const picked = selectPlayableWords(CANDIDATES, new Set<string>(), 5)
    expect(picked).toEqual([])
  })

  it('accepts a plain array as the available-audio source, not just a Set', () => {
    const picked = selectPlayableWords(CANDIDATES, ['word_mama.mp3', 'word_hushi.mp3'], 2)
    expect(picked.map((item) => item.id)).toEqual(['mama', 'hushi'])
  })

  it('reports per-candidate audio availability', () => {
    const available = new Set(['word_mama.mp3'])
    expect(hasAudio(CANDIDATES[0], available)).toBe(true)
    expect(hasAudio(CANDIDATES[1], available)).toBe(false)
  })

  it('gives every real word pool entry a word-level audio id that the guard understands', () => {
    // 真实 770 词全部符合 WordCandidate 结构，且各自有词级录音文件名。
    const files = new Set(WORDS.map((word) => wordAudioFile(word)))
    for (const word of WORDS) {
      expect(hasAudio(word, files)).toBe(true)
    }
    const playable = selectPlayableWords(WORDS, files, WORDS.length)
    expect(playable).toHaveLength(WORDS.length)
  })
})
