import type { Syllable } from '../data/syllables'
import { audioTextFor } from '../data/audio-plan'
import { characterFor, type Word } from '../data/words'

let audioContext: AudioContext | null = null
let unlocked = false
let manifest: Set<string> | null = null
let currentAudio: HTMLAudioElement | null = null

export type AudioSource = 'file' | 'speech' | 'tone'

export type PlaybackInfo = {
  file: string
  source: AudioSource
  text?: string
  rate: number
  at: number
}

let lastPlayback: PlaybackInfo | null = null

// 供「报错」功能记录孩子实际听到的是录音、语音合成还是调型提示音。
export function lastPlaybackInfo(): PlaybackInfo | null {
  return lastPlayback
}

function ensureContext(): AudioContext | null {
  if (audioContext) return audioContext
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  audioContext = new Ctor()
  return audioContext
}

export function unlockAudio(): void {
  if (unlocked) return
  unlocked = true

  try {
    const context = ensureContext()
    if (context && context.state === 'suspended') void context.resume()
    if (context) {
      const buffer = context.createBuffer(1, 1, 22050)
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.start(0)
    }
  } catch {
    // 音频不可用时静默降级
  }

  try {
    const utterance = new SpeechSynthesisUtterance('')
    utterance.volume = 0
    window.speechSynthesis.speak(utterance)
  } catch {
    // ignore
  }
}

function beep(frequency: number, duration: number, delay = 0, type: OscillatorType = 'sine'): void {
  const context = ensureContext()
  if (!context) return
  if (context.state === 'suspended') void context.resume()

  const start = context.currentTime + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export function playSuccess(): void {
  beep(660, 0.12, 0)
  beep(880, 0.16, 0.1)
}

export function playError(): void {
  beep(220, 0.16, 0, 'triangle')
}

export function playFanfare(): void {
  beep(523.25, 0.12, 0)
  beep(659.25, 0.12, 0.11)
  beep(783.99, 0.12, 0.22)
  beep(1046.5, 0.32, 0.33)
}

export function playChestOpen(): void {
  beep(196, 0.1, 0, 'triangle')
  beep(164, 0.14, 0.1, 'triangle')
  beep(523.25, 0.1, 0.24)
  beep(659.25, 0.1, 0.34)
  beep(783.99, 0.26, 0.44)
}

const TONE_CONTOURS: Record<number, Array<[number, number]>> = {
  1: [[300, 0.06], [320, 0.44]],
  2: [[260, 0.1], [300, 0.16], [390, 0.28]],
  3: [[300, 0.1], [220, 0.16], [210, 0.1], [350, 0.24]],
  4: [[430, 0.08], [330, 0.16], [210, 0.36]]
}

export function playToneContour(tone: number): void {
  cancelSpeech()
  const context = ensureContext()
  if (!context) return
  if (context.state === 'suspended') void context.resume()

  const points = TONE_CONTOURS[tone] ?? TONE_CONTOURS[1]
  const start = context.currentTime + 0.02
  const total = points.reduce((sum, [, duration]) => sum + duration, 0)
  const oscillator = context.createOscillator()
  const gain = context.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(points[0][0], start)
  let cursor = start
  for (const [frequency, duration] of points) {
    cursor += duration
    oscillator.frequency.linearRampToValueAtTime(frequency, cursor)
  }

  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, cursor)

  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(start)
  oscillator.stop(cursor + 0.03)
}

async function getManifest(): Promise<Set<string>> {
  if (manifest) return manifest
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}audio/manifest.json`, {
      cache: 'force-cache'
    })
    if (!response.ok) throw new Error('manifest missing')
    const data = (await response.json()) as { files?: string[] }
    manifest = new Set(Array.isArray(data.files) ? data.files : [])
  } catch {
    manifest = new Set()
  }
  return manifest
}

/** 清单里的全部文件名（音频检查页的目录来源）。失败/缺失返回空数组，页面可降级。 */
export async function loadManifestFiles(): Promise<string[]> {
  const files = await getManifest()
  return Array.from(files)
}

function cancelSpeech(): void {
  try {
    window.speechSynthesis?.cancel()
  } catch {
    // ignore
  }
}

function speak(text: string, rate: number): void {
  if (!('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = rate
    utterance.pitch = 1.05
    window.speechSynthesis.speak(utterance)
  } catch {
    // ignore
  }
}

export function speakNpc(line: string): void {
  if (!line.trim() || !window.speechSynthesis) return
  try {
    window.speechSynthesis.cancel()
    if (currentAudio) {
      currentAudio.pause()
      currentAudio = null
    }
    const utterance = new SpeechSynthesisUtterance(line)
    utterance.lang = 'zh-CN'
    utterance.rate = 1
    utterance.pitch = 1.05
    window.speechSynthesis.speak(utterance)
  } catch {
    // 语音不可用时保持文字气泡
  }
}

function playToneFallback(
  file: string,
  speakText: string | undefined,
  rate: number,
  tone?: number
): void {
  // 有可用汉字才用语音合成读汉字；没有汉字时不要再读带调拼音（浏览器会把
  // "sě" / "zà" 这类读成英文字母），改为播放调型提示音，至少把声调讲清楚。
  if (speakText) {
    if ('speechSynthesis' in window) {
      speak(speakText, rate)
      lastPlayback = { file, source: 'speech', text: speakText, rate, at: Date.now() }
    }
    return
  }
  if (tone) {
    playToneContour(tone)
    lastPlayback = { file, source: 'tone', rate, at: Date.now() }
  }
}

async function playFile(
  file: string,
  speakText: string | undefined,
  rate: number,
  tone?: number
): Promise<void> {
  cancelSpeech()
  const files = await getManifest()

  if (!files.has(file)) {
    playToneFallback(file, speakText, rate, tone)
    return
  }

  try {
    if (currentAudio) {
      currentAudio.pause()
      currentAudio = null
    }
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${file}`)
    audio.playbackRate = rate
    currentAudio = audio
    await audio.play()
    lastPlayback = { file, source: 'file', rate, at: Date.now() }
  } catch {
    playToneFallback(file, speakText, rate, tone)
  }
}

export async function playSyllable(syllable: Syllable, rate = 1): Promise<void> {
  // 只有拿到一个真实汉字（录音用字或兜底汉字）时才交给语音合成；否则传 undefined，
  // 让缺失/播放失败时回退到调型提示音，而不是把带调拼音读成英文字母。
  const speakText =
    audioTextFor(syllable.base, syllable.tone) ??
    characterFor(syllable.base, syllable.tone)
  await playFile(`${syllable.id}.mp3`, speakText, rate, syllable.tone)
}

export async function playWord(word: Word, rate = 0.9): Promise<void> {
  await playFile(`${word.audioId}.mp3`, word.word, rate)
}
