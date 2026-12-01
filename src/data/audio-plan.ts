import type { Tone } from '../game/tone'
import { markTone } from '../game/tone'
import { characterFor } from './words'

// 单字多音时语音合成会读成常用读音，改用同音单音字保证声调正确。
export const AUDIO_CHAR_OVERRIDES: Record<string, string> = {
  // lǎi 没有基础汉字（曾用襰，但 edge-tts 把它合成了和 lài 一样的四声降轮廓，
  // 会误导孩子，弃用）；䂾 是 lǎi 的正规单音字（石部，U+40BE，康熙字典「里亥切，
  // 来上声，磨也」），edge-tts 合出的是三声低轮廓，与 lài（降）/ lái（升）可区分
  // （F0 复核见 scripts/check_tone_contours.py 的方法）。它超出 pinyin-pro 的基础
  // 汉字库，程序无法校验首读音，参考读音改在 audio-plan.test.ts 的
  // MANUALLY_VERIFIED_OVERRIDES 里按外部字典（康熙字典）手写登记。
  'lai:3': '䂾',
  // nōu 没有基础汉字（nou 的常用字只有 nòu「耨」）；𱞆 是 nōu 的正规单音字
  // （心部，U+31786，现代字典「读音 nōu，愤恨，厌恶」）。它落在 CJK 扩展 H 区，
  // 比 lǎi 的 䂾（扩展 A）生僻得多：edge-tts 全部 8 个中文音色都报
  // "No audio was received"，合不出 mp3。所以 n_ou_1.mp3 用 2026-11-10 用户提供的
  // 真人 nōu 录音（wav 转 mp3），并列入 NO_EDGE_TTS 把它排除在 edge-tts 录音计划
  // 之外（防将来 --force 全量重录时 edge-tts 失败把磁盘人声文件删掉）；𱞆 同时登记
  // 给浏览器 speechSynthesis 兜底。它超出 pinyin-pro 字典，参考读音在
  // audio-plan.test.ts 的 MANUALLY_VERIFIED_OVERRIDES 里按外部字典（zdic.net 简/繁）手写登记。
  'nou:1': '𱞆',
  'pian:2': '骈',
  'ga:1': '旮',
  'juan:3': '捲',
  'fa:4': '珐',
  'zang:4': '葬',
  'zuan:1': '躜',
  'cen:1': '嵾',
  'ci:1': '疵',
  'cuan:2': '巑',
  'liao:3': '蓼',
  'piao:4': '票',
  'diao:4': '钓',
  'hang:2': '航',
  'jiao:4': '叫',
  'xing:4': '姓',
  'zhang:3': '掌',
  // 第二批：录音质检（F0 声调轨迹）发现合成器把这些多音字读成了别的声调，换成单音字重录。
  'gan:1': '柑',
  'hai:1': '咍',
  'jue:2': '决',
  'juan:4': '倦',
  'pie:3': '丿',
  'men:1': '椚',
  'quan:1': '悛',
  'sai:1': '腮',
  'sa:1': '仨',
  'wai:1': '竵',
  'wa:4': '腽',
  'yan:4': '雁',
  'zhuan:3': '竱',
  'zuan:4': '攥',
  // 第三批（2026-11-13 QA 批次）：F0/听感复核发现多音字被 edge-tts 读成别的声调，换单音字重录。
  'la:3': '藞',
  'wa:3': '瓦',
  'ha:1': '紦'
}

// 找不到单音字可用的声调：不生成录音，交给浏览器语音合成兜底，正式版需要人工补录。
export const AUDIO_SKIP = new Set(['dei:3', 'jue:3', 'li:1', 'ning:3'])

// 不交给 edge-tts 合成语料库的声调（key 为 `${base}:${tone}`）。
// 目前只有一类：由**真人录音**提供的 mp3，edge-tts 合不出来也不该去覆盖它——
// 把这些 key 排进 edge-tts 计划之外，防将来 `--force` 全量重录时 edge-tts 失败把
// 磁盘上的人声文件删掉。它们仍保留 TTS 汉字（AUDIO_CHAR_OVERRIDES）给浏览器
// speechSynthesis 兜底，并照常进 manifest（磁盘上有对应 mp3）。
// nou:1 → 𱞆（心部 U+31786，扩展 H 区）：edge-tts 全部 8 个中文音色报
// "No audio was received"，n_ou_1.mp3 用 2026-11-10 用户提供的真人 nōu 录音（wav 转 mp3）。
// 2026-11-30（§7.AP）：nōu 同样「没有任何汉字能读」，已从题库剔除、n_ou_1.mp3 已删除，
// 因此这条保护现在不生效（音节不在 SYLLABLES 里，录音计划也不会生成它）；保留以备回退。
export const NO_EDGE_TTS = new Set(['nou:1'])

export function audioTextFor(base: string, tone: Tone): string | undefined {
  const key = `${base}:${tone}`
  if (AUDIO_SKIP.has(key)) return undefined
  return AUDIO_CHAR_OVERRIDES[key] ?? characterFor(base, tone)
}

// 没有任何字典区（含 CJK 扩展区）存在对应汉字的声调组合：edge-tts 无法靠"喂字"
// 合成，只能直接读**带调拼音串**（如 sě）。这些 key 只作为 edge-tts 的录音源文本，
// 绝不进 AUDIO_CHAR_OVERRIDES（那是浏览器 speechSynthesis 兜底用的，会把 "sě" 读成
// 英文字母——§7.H 修过的坑）。浏览器侧这些音节仍走调型提示音（audioTextFor 返回 undefined）。
// se:3（sě）：pypinyin/pinyin-pro 在基础 CJK + 扩展 A + 兼容区全 0 字；edge-tts
// zh-CN-XiaoxiaoNeural 直接合 "sě" 的 F0 轮廓经 scripts/check_tone_contours.py 方法
// 核验为三声低 V 形（span ≈ −0.8），与 s_e_4（sè，降调 span −5.39）可分。
// ri:2（rí，2026-11-13 内容核验）：rī/rí/rǐ 三个声调在任何字典区都无规范汉字
//（只有 rì 有「日」），故 r_i_2.mp3 由 edge-tts 直接合带调拼音串 "rí" 生成。
// 2026-11-13 QA 批次（用户报"没声音"）再补 4 组：sí（s_i_2）、kà（k_a_4）、tá（t_a_2）、
// cē（c_e_1）——单音字扫描（pinyin-pro 基础 CJK + 扩展 A，§7.T 同口径）确认这四组
// 在所有声调上都无单音字，edge-tts 合带调拼音串；浏览器兜底路径不变（仍走调型提示音）。
// 2026-11-30（§7.AP）：这 6 个组合都「没有任何汉字能读」，已整体从题库剔除，
// 对应 mp3 也从 public/audio 删除（1979 → 1972）。集合保留用于记录判定来源，
// 将来若出现"合法但无字"的音节仍可复用这套拼音源机制。
export const AUDIO_PINYIN_RECORDINGS = new Set([
  'se:3',
  'ri:2',
  'si:2',
  'ka:4',
  'ta:2',
  'ce:1'
])

/** edge-tts 录音源文本：拼音源（AUDIO_PINYIN_RECORDINGS）用 markTone 带调拼音串，
 *  其余回落汉字（audioTextFor）。供录音计划生成（export-audio-plan.ts）与清单守卫
 *  （audio-manifest.test.js）共用；浏览器 speechSynthesis 兜底仍只认 audioTextFor。 */
export function recordingTextFor(base: string, tone: Tone): string | undefined {
  const key = `${base}:${tone}`
  if (AUDIO_PINYIN_RECORDINGS.has(key)) return markTone(base, tone)
  return audioTextFor(base, tone)
}

/** 该音节会不会产出一条 edge-tts 录音（mp3）。供录音计划生成与清单一致性校验共用。
 *  源文本取 recordingTextFor（拼音串或汉字）；NO_EDGE_TTS 里的音节（真人录音）
 *  不走 edge-tts，返回 false。 */
export function hasRecordingText(base: string, tone: Tone): boolean {
  const key = `${base}:${tone}`
  if (NO_EDGE_TTS.has(key)) return false
  return recordingTextFor(base, tone) !== undefined
}
