import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { hasRecordingText, recordingTextFor } from '../src/data/audio-plan'
import { SYLLABLES } from '../src/data/syllables'
import { WORDS } from '../src/data/words'

type Item = { file: string; text: string; label: string; tone?: number }

const items: Item[] = []

for (const word of WORDS) {
  items.push({ file: `${word.audioId}.mp3`, text: word.word, label: word.pinyin })
}

for (const syllable of SYLLABLES) {
  // 只为"由 edge-tts 合成 mp3"的音节写计划条目。NO_EDGE_TTS 里的音节（如
  // nou:1 → 𱞆）不交给 edge-tts——n_ou_1.mp3 用真人录音，需保护它不被全量
  // --force 重录时 edge-tts 覆盖/删除，所以这里跳过；文件与 manifest 仍由磁盘为准。
  if (!hasRecordingText(syllable.base, syllable.tone)) continue
  // 源文本走 recordingTextFor：拼音源（如 se:3 → "sě"）取带调拼音串，汉字源取汉字。
  const text = recordingTextFor(syllable.base, syllable.tone)
  if (text) items.push({ file: `${syllable.id}.mp3`, text, label: syllable.pinyin, tone: syllable.tone })
}

const out = fileURLToPath(new URL('./audio-plan.json', import.meta.url))
writeFileSync(out, `${JSON.stringify({ items }, null, 2)}\n`, 'utf8')
console.log(`wrote ${items.length} items (${WORDS.length} words, ${items.length - WORDS.length} syllables) to ${out}`)
