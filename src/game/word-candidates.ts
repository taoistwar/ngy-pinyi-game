import { markTone, type Tone } from './tone'

// 「生成游戏词」的可播放词挑选层（纯叶子：只依赖同层 `tone.ts`，不 import
// progress / screens / components / data）。
//
// 选词前必须先确认「拼音对应的音频文件存在」：词语辨调关卡真正播放的是**词级**
// 录音 `word_<id>.mp3`。候选词的这个词级录音不在音频集合里，就跳过它、看下一个，
// 避免孩子听到的是缺失文件的语音合成兜底（听感与录音不等价，见 CURRENT_STATE §10.5）。

export type WordCandidate = {
  id: string
  word: string
  parts: Array<{ base: string; tone: Tone }>
}

// 音频集合既可以是磁盘/清单导出的数组，也可以是 Set；统一按成员判断处理。
export type AvailableAudio = readonly string[] | ReadonlySet<string>

/** 候选词的词级录音文件名（`words.ts` 的 audioId 规则：`word_<id>`）。 */
export function wordAudioFile(candidate: Pick<WordCandidate, 'id'>): string {
  return `word_${candidate.id}.mp3`
}

/** 用 `markTone` 由 parts 渲染带调拼音（空格分隔），与 `words.ts` 的 pinyin 生成一致。 */
export function wordPinyin(candidate: Pick<WordCandidate, 'parts'>): string {
  return candidate.parts.map((part) => markTone(part.base, part.tone)).join(' ')
}

function contains(available: AvailableAudio, file: string): boolean {
  if (available instanceof Set) return available.has(file)
  return (available as string[]).includes(file)
}

/** 该候选词的词级录音是否存在于传入的音频集合。 */
export function hasAudio(candidate: Pick<WordCandidate, 'id'>, available: AvailableAudio): boolean {
  return contains(available, wordAudioFile(candidate))
}

/**
 * 按顺序挑选可播放的词：逐个候选检查其词级录音是否存在，缺失就跳过、继续看下一个，
 * 凑满 `count` 为止；候选不足则返回实际能选到的数量。
 *
 * 无随机、顺序确定，结果可复现（测试不依赖随机）。
 */
export function selectPlayableWords<T extends WordCandidate>(
  candidates: readonly T[],
  available: AvailableAudio,
  count: number
): T[] {
  if (count <= 0) return []
  const picked: T[] = []
  for (const candidate of candidates) {
    if (picked.length >= count) break
    if (contains(available, wordAudioFile(candidate))) picked.push(candidate)
  }
  return picked
}
