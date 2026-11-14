// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AudioReview } from './AudioReview'
import { loadManifestFiles, playSyllable, playWord } from '../game/audio'

vi.mock('../game/audio', () => ({
  playSyllable: vi.fn().mockResolvedValue(undefined),
  playWord: vi.fn().mockResolvedValue(undefined),
  loadManifestFiles: vi.fn().mockResolvedValue(['m_a_2.mp3', 'word_mama.mp3']),
  unlockAudio: vi.fn()
}))

beforeEach(() => {
  vi.mocked(playSyllable).mockClear()
  vi.mocked(playWord).mockClear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AudioReview', () => {
  it('groups the manifest by category and plays syllables through the audio layer', async () => {
    const user = userEvent.setup()
    render(<AudioReview onBack={() => {}} />)

    // 加载态 → 清单异步到位后渲染分组
    expect(screen.getByText(/音频检查/)).toBeTruthy()
    const row = await screen.findByRole('button', { name: /má/ })
    expect(row).toBeTruthy()
    // 词语组与音节组分开
    expect(screen.getByText('词语')).toBeTruthy()
    expect(screen.getByText('妈妈')).toBeTruthy()

    await user.click(row)
    expect(vi.mocked(playSyllable)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(playSyllable).mock.calls[0][0].id).toBe('m_a_2')

    const wordRow = await screen.findByRole('button', { name: /妈妈/ })
    await user.click(wordRow)
    expect(vi.mocked(playWord)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(playWord).mock.calls[0][0].id).toBe('mama')
    expect(vi.mocked(playWord).mock.calls[0][0].audioId).toBe('word_mama')
  })

  it('plays word audio only via the word path, never the syllable path', async () => {
    const user = userEvent.setup()
    vi.mocked(loadManifestFiles).mockResolvedValueOnce(['word_mama.mp3'])
    render(<AudioReview onBack={() => {}} />)

    const wordRow = await screen.findByRole('button', { name: /妈妈/ })
    await user.click(wordRow)
    expect(vi.mocked(playWord)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(playSyllable)).not.toHaveBeenCalled()
  })

  it('shows an empty notice when the manifest is empty and offers no rows', async () => {
    vi.mocked(loadManifestFiles).mockResolvedValueOnce([])
    render(<AudioReview onBack={() => {}} />)

    expect(await screen.findByText(/清单为空或加载失败/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /má/ })).toBeNull()
  })

  it('calls onBack from the header button', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<AudioReview onBack={onBack} />)

    await user.click(screen.getByRole('button', { name: '返回' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('marks the playing row and unmarks the previous one', async () => {
    const user = userEvent.setup()
    vi.mocked(loadManifestFiles).mockResolvedValueOnce(['m_a_1.mp3', 'm_a_2.mp3'])
    render(<AudioReview onBack={() => {}} />)

    const first = await screen.findByRole('button', { name: /mā/ })
    await user.click(first)
    expect(first.className).toContain('is-playing')

    const second = screen.getByRole('button', { name: /má/ })
    await user.click(second)
    expect(second.className).toContain('is-playing')
    expect(first.className).not.toContain('is-playing')
    expect(vi.mocked(playSyllable)).toHaveBeenCalledTimes(2)
  })

  it('locks unknown files into a disabled "other" row', async () => {
    vi.mocked(loadManifestFiles).mockResolvedValueOnce(['stray.mp3'])
    render(<AudioReview onBack={() => {}} />)

    const row = (await screen.findByRole('button', { name: /stray/ })) as HTMLButtonElement
    expect(row.disabled).toBe(true)
    expect(screen.getByText('其他')).toBeTruthy()
  })
})
