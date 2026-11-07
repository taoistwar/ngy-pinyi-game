import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { audioTextFor } from '../src/data/audio-plan'
import { SYLLABLES } from '../src/data/syllables'
import { WORDS } from '../src/data/words'

type Item = { file: string; text: string; label: string; tone?: number }

const items: Item[] = []

for (const word of WORDS) {
  items.push({ file: `${word.audioId}.mp3`, text: word.word, label: word.pinyin })
}

for (const syllable of SYLLABLES) {
  const text = audioTextFor(syllable.base, syllable.tone)
  if (text) items.push({ file: `${syllable.id}.mp3`, text, label: syllable.pinyin, tone: syllable.tone })
}

const out = fileURLToPath(new URL('./audio-plan.json', import.meta.url))
writeFileSync(out, `${JSON.stringify({ items }, null, 2)}\n`, 'utf8')
console.log(`wrote ${items.length} items (${WORDS.length} words, ${items.length - WORDS.length} syllables) to ${out}`)
