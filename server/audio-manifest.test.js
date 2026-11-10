import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { AUDIO_SKIP, recordingTextFor } from '../src/data/audio-plan'
import { SYLLABLES } from '../src/data/syllables'
import { WORDS } from '../src/data/words'

const audioDir = fileURLToPath(new URL('../public/audio/', import.meta.url))
const manifestPath = path.join(audioDir, 'manifest.json')

function listed() {
  const data = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return Array.isArray(data.files) ? data.files.filter((file) => typeof file === 'string') : []
}

function onDisk() {
  return readdirSync(audioDir).filter((file) => file.endsWith('.mp3'))
}

describe('audio manifest', () => {
  it('lists exactly the audio files that exist on disk', () => {
    const files = listed()
    expect(files.length).toBeGreaterThan(0)
    expect(new Set(files).size).toBe(files.length)
    expect(files.slice().sort()).toEqual(onDisk().sort())
  })

  it('covers every word with a recording', () => {
    const files = new Set(listed())
    const missing = WORDS.filter((word) => !files.has(`${word.audioId}.mp3`)).map((word) => word.audioId)
    expect(missing).toEqual([])
  })

  it('covers every syllable that has a recording source (character or marked-pinyin string)', () => {
    const files = new Set(listed())
    const missing = SYLLABLES.filter(
      (syllable) => recordingTextFor(syllable.base, syllable.tone) && !files.has(`${syllable.id}.mp3`)
    ).map((syllable) => syllable.id)
    expect(missing).toEqual([])
  })

  it('does not claim audio for syllables left on browser speech', () => {
    const files = new Set(listed())
    const skipped = SYLLABLES.filter((syllable) => AUDIO_SKIP.has(`${syllable.base}:${syllable.tone}`))
    expect(skipped.length).toBeGreaterThan(0)
    expect(skipped.filter((syllable) => files.has(`${syllable.id}.mp3`))).toEqual([])
  })

  it('has non-empty mp3 files', () => {
    const empty = onDisk().filter((file) => statSync(path.join(audioDir, file)).size < 500)
    expect(empty).toEqual([])
  })
})
