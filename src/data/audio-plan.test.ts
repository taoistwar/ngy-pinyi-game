import { describe, expect, it } from 'vitest'
import { pinyin } from 'pinyin-pro'
import { BY_BASE, SYLLABLES } from './syllables'
import { AUDIO_CHAR_OVERRIDES, AUDIO_PINYIN_RECORDINGS, AUDIO_SKIP, audioTextFor, hasRecordingText, recordingTextFor } from './audio-plan'

function firstReading(char: string): string {
  const r = pinyin(char, { type: 'array', toneType: 'num', multiple: true }) as string[]
  // pinyin-pro 对基础汉字以外的字会原样返回；这里统一标为未解析（空串）。
  return r[0] === char ? '' : r[0]
}

// pinyin-pro 的汉字库不覆盖 CJK 扩展区（U+3400–U+4DBF）。
// 以下 override 的选字落在扩展区，参考读音按康熙字典手工登记；
// 其 edge-tts 声调轮廓已用 F0 自相关单独验证过（scripts/check_tone_contours.py 的方法）。
const MANUALLY_VERIFIED_OVERRIDES: Record<string, string> = {
  // 䂾 石部 U+40BE 康熙「里亥切，来上声，磨也」→ lǎi（三声）
  'lai:3': 'lai3',
  // 𱞆 心部 U+31786 现代字典「读音 nōu，愤恨，厌恶」（zdic.net）→ nōu（一声）
  'nou:1': 'nou1'
}

/** 解析 override 字符的参考读音：有手工登记则用登记值，否则用 pinyin-pro。 */
function refReading(key: string, char: string): string {
  if (key in MANUALLY_VERIFIED_OVERRIDES) return MANUALLY_VERIFIED_OVERRIDES[key]
  return firstReading(char)
}

describe('audio plan', () => {
  it('uses single-reading characters whose first reading matches the target tone', () => {
    const mismatches = Object.entries(AUDIO_CHAR_OVERRIDES).filter(([key, char]) => {
      const match = key.match(/^(.+):([1-4])$/)
      if (!match) return true
      const ref = refReading(key, char)
      if (!ref) return true
      return ref !== `${match[1]}${match[2]}`
    })
    expect(mismatches).toEqual([])
  })

  it('only skips valid syllables that fall back to browser speech', () => {
    for (const key of AUDIO_SKIP) {
      const [base, tone] = key.split(':')
      expect(BY_BASE.has(base)).toBe(true)
      expect(['1', '2', '3', '4']).toContain(tone)
    }
    expect(AUDIO_SKIP.has('dei:3')).toBe(true)
  })

  it('keeps every planned syllable on its reference reading', () => {
    const mismatches = SYLLABLES.filter((syllable) => {
      const text = audioTextFor(syllable.base, syllable.tone)
      if (!text) return false
      const key = `${syllable.base}:${syllable.tone}`
      const ref = refReading(key, text)
      return !ref || ref !== `${syllable.base}${syllable.tone}`
    }).map((syllable) => syllable.id)
    expect(mismatches).toEqual([])
  })

  it('manually verifies overrides pinyin-pro cannot resolve', () => {
    for (const [key, ref] of Object.entries(MANUALLY_VERIFIED_OVERRIDES)) {
      const [base, tone] = key.split(':')
      const char = AUDIO_CHAR_OVERRIDES[key]
      // 补充平面（CJK 扩展 B 及以上，如 𱞆 U+31786）的汉字在 JS 里是代理对，
      // string length 为 2；用码点数（展开为迭代码点）判断"单个汉字"。
      expect([...char], `override ${key} must be a single code point`).toHaveLength(1)
      expect(ref, `manual reading for ${key}`).toBe(`${base}${tone}`)
    }
  })

  it('prefers the override character for polyphonic syllables', () => {
    expect(audioTextFor('zang', 4)).toBe('葬')
    expect(audioTextFor('hang', 2)).toBe('航')
    expect(audioTextFor('zhang', 3)).toBe('掌')
    expect(audioTextFor('dei', 3)).toBeUndefined()
    expect(audioTextFor('lai', 3)).toBe('䂾')
    expect(audioTextFor('nou', 1)).toBe('𱞆')
  })

  it('feeds edge-tts the marked-pinyin string for tone combinations that have no source character', () => {
    // sě 在任何字典区都没有汉字（pypinyin/pinyin-pro 全 0），edge-tts 只能直接读带调拼音串。
    // 该源文本仅供 edge-tts 录音计划使用，绝不进 AUDIO_CHAR_OVERRIDES（浏览器合成会把 "sě" 读成英文字母，见 §7.H）。
    expect(AUDIO_PINYIN_RECORDINGS.has('se:3')).toBe(true)
    expect(recordingTextFor('se', 3)).toBe('sě')
    // 浏览器兜底路径不变：audioTextFor 对 se:3 仍返回 undefined（characterFor 无字 → 走调型提示音）。
    expect(audioTextFor('se', 3)).toBeUndefined()
    // rí 同样没有任何规范汉字（rī/rí/rǐ 三声调皆无通用汉字，只有 rì 有「日」，
    // 2026-11-13 内容核验），走同一机制：edge-tts 直接合带调拼音串，浏览器兜底不变。
    expect(AUDIO_PINYIN_RECORDINGS.has('ri:2')).toBe(true)
    expect(recordingTextFor('ri', 2)).toBe('rí')
    expect(hasRecordingText('ri', 2)).toBe(true)
    expect(audioTextFor('ri', 2)).toBeUndefined()
  })

  it('records 2026-11-13 QA batch: pinyin sources for four no-character syllables, char overrides for three wrong-tone/missing clips', () => {
    // 用户 QA（2026-11-13）报 7 个音节：5 个"没声音"（此前无录音、只播调型提示音）+
    // 2 个"音调没读对"（佤/哈 多音字被 edge-tts 读歪；F0 脚本实测 h_a_1 span −2.56 下降、
    // w_a_3 轨迹太平）。单音字扫描（pinyin-pro 基础 CJK + 扩展 A，§7.T 同口径）：
    // sí/kà/tá/cē 四组全无单音字 → 走 AUDIO_PINYIN_RECORDINGS 拼音串；
    // lǎ 有 藞（基础区）、wǎ 有 瓦、hā 有 紦 → AUDIO_CHAR_OVERRIDES 换单音字重录
    //（同 §7.O 䂾 路径；瓦/紦/藞 都在 pinyin-pro 基础区，参考读音由
    // "keeps every planned syllable on its reference reading" 用例自动校验，无需手工登记）。
    for (const [base, tone, pinyinText] of [
      ['si', 2, 'sí'],
      ['ka', 4, 'kà'],
      ['ta', 2, 'tá'],
      ['ce', 1, 'cē']
    ] as const) {
      const key = `${base}:${tone}`
      expect(AUDIO_PINYIN_RECORDINGS.has(key), `${key} 无单音字，须走拼音源`).toBe(true)
      expect(recordingTextFor(base, tone)).toBe(pinyinText)
      expect(hasRecordingText(base, tone)).toBe(true)
      // 浏览器兜底不进拼音串（§7.H）：audioTextFor 保持 undefined → 走调型提示音。
      expect(audioTextFor(base, tone)).toBeUndefined()
    }
    // 单音字 override（有汉字源，edge-tts 喂字 + 浏览器兜底可读）：
    expect(audioTextFor('la', 3)).toBe('藞')
    expect(audioTextFor('wa', 3)).toBe('瓦')
    expect(audioTextFor('ha', 1)).toBe('紦')
    expect(recordingTextFor('la', 3)).toBe('藞')
    expect(recordingTextFor('wa', 3)).toBe('瓦')
    expect(recordingTextFor('ha', 1)).toBe('紦')
  })

  it('falls back to the character source for tones not in the pinyin-recording set', () => {
    expect(AUDIO_PINYIN_RECORDINGS.has('zang:4')).toBe(false)
    // 非拼音源条目回落 audioTextFor（汉字）：
    expect(recordingTextFor('zang', 4)).toBe('葬')
    // 两者都没有的条目返回 undefined（不进录音计划）：
    expect(recordingTextFor('dei', 3)).toBeUndefined()
    // 汉字源与拼音源都不缺的条目优先拼音源：
    expect(recordingTextFor('se', 4)).toBe('色') // se:4 走汉字源（AUDIO_PINYIN_RECORDINGS 里没有 se:4）
  })
})
