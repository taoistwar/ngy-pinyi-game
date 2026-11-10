import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { WORDS } from '../src/data/words'
import {
  selectPlayableWords,
  wordAudioFile,
  type WordCandidate
} from '../src/game/word-candidates'

// 「生成游戏词」守卫的可用入口：按当前磁盘/清单里真实存在的录音挑选可播放词。
// 逐个候选检查其词级录音 word_<id>.mp3 是否存在，缺失就跳过、选下一个（不静默
// 把缺录音的词塞给孩子的语音合成兜底）。用法见 package.json 的 words:select。

type Manifest = { files?: string[] }

function loadAvailableFiles(): Set<string> {
  const manifestPath = fileURLToPath(new URL('../public/audio/manifest.json', import.meta.url))
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest
  return new Set(Array.isArray(manifest.files) ? manifest.files : [])
}

// 候选来源：默认用完整 770 词库；也可传入一个 JSON 候选文件（WordCandidate[]）
// 来对更大/未录制的候选表挑可播放词。
function loadCandidates(spec: string): WordCandidate[] {
  if (!spec) return WORDS
  const parsed = JSON.parse(readFileSync(spec, 'utf8')) as WordCandidate[]
  if (!Array.isArray(parsed)) throw new Error(`candidate source must be a JSON array: ${spec}`)
  return parsed
}

const args = process.argv.slice(2)
const source = args.find((arg) => !arg.startsWith('--')) ?? ''
const countMatch = args.find((arg) => arg.startsWith('--count='))
const count = countMatch ? Number(countMatch.split('=')[1]) : 0

const available = loadAvailableFiles()
const candidates = loadCandidates(source)
const picked = selectPlayableWords(candidates, available, count || candidates.length)
const pickedIds = new Set(picked.map((item) => item.id))
const skipped = candidates.filter((item) => !pickedIds.has(item.id))

console.log(`candidates ${candidates.length} | available recordings ${available.size}`)
console.log(`picked ${picked.length}` + (count ? ` (capped at ${count})` : ''))
for (const item of picked.slice(0, 200)) {
  console.log(`  ✓ ${item.id}  ${item.word}  [${wordAudioFile(item)}]`)
}
if (picked.length > 200) console.log(`  … and ${picked.length - 200} more`)

console.log(`\nskipped ${skipped.length} (word-level recording missing → not played, would fall back to speech synthesis)`)
for (const item of skipped.slice(0, 200)) {
  console.log(`  ✗ ${item.id}  ${item.word}  missing ${wordAudioFile(item)}`)
}
if (skipped.length > 200) console.log(`  … and ${skipped.length - 200} more`)
