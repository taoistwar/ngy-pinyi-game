// 一次性排查工具：为 QA 标记的音节找出“只有一个读音”的候选汉字。
import { readFileSync } from 'node:fs'
import { polyphonic, pinyin } from 'pinyin-pro'
import { WORDS } from '../src/data/words'

const report = JSON.parse(readFileSync('scripts/audio-review.json', 'utf8')) as { files: string[] }
const plan = JSON.parse(readFileSync('scripts/audio-plan.json', 'utf8')) as {
  items: Array<{ file: string; text: string; label: string; tone?: number }>
}
const byFile = new Map(plan.items.map((item) => [item.file, item]))

const wordChars = new Set(WORDS.flatMap((word) => Array.from(word.word)))
const singleReading = new Map<string, string[]>()
for (let code = 0x4e00; code <= 0x9fa5; code++) {
  const char = String.fromCharCode(code)
  const readings = polyphonic(char)
  if (readings.length !== 1 || readings[0].includes(' ')) continue
  const label = pinyin(char)
  const bucket = singleReading.get(label)
  if (bucket) bucket.push(char)
  else singleReading.set(label, [char])
}

for (const file of report.files) {
  const item = byFile.get(file)
  if (!item?.tone) continue
  const options = singleReading.get(item.label) ?? []
  const ranked = [...options].sort((a, b) => Number(wordChars.has(b)) - Number(wordChars.has(a)))
  console.log(
    `${file} ${item.label} 当前=${item.text} 候选=${ranked.slice(0, 10).join(' ') || '无'}`
  )
}
