import { useEffect, useState } from 'react'
import { buildAudioCatalog, type CatalogItem } from '../game/audio-catalog'
import { loadManifestFiles, playSyllable, playWord, unlockAudio } from '../game/audio'

type Props = {
  onBack: () => void
}

export function AudioReview({ onBack }: Props) {
  const [files, setFiles] = useState<string[] | null>(null)
  const [playingKey, setPlayingKey] = useState<string | null>(null)

  useEffect(() => {
    unlockAudio()
    let alive = true
    loadManifestFiles().then((list) => {
      if (alive) setFiles(list)
    })
    return () => {
      alive = false
    }
  }, [])

  function play(item: CatalogItem) {
    setPlayingKey(item.key)
    if (item.syllable) void playSyllable(item.syllable)
    else if (item.word) void playWord(item.word)
  }

  const catalog = files === null ? null : buildAudioCatalog(files)

  return (
    <div className="screen audio-review-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onBack} aria-label="返回">
          ←
        </button>
        <div className="play-progress">
          <div className="meta">
            <span>音频检查</span>
            <span>{catalog ? `共 ${catalog.total} 条` : '加载中'}</span>
          </div>
        </div>
      </header>

      {files === null ? (
        <p className="audio-review-note">正在读取音频清单…</p>
      ) : catalog && catalog.total === 0 ? (
        <p className="audio-review-note">清单为空或加载失败，请稍后重试。</p>
      ) : (
        <div className="audio-review-list">
          <p className="audio-review-tip">点按任意一条播放，逐个检查是否学会。</p>
          {catalog!.groups.map((group) => (
            <section className="audio-group" key={group.id}>
              <h2>
                {group.label}
                <span className="audio-group-count">{group.items.length}</span>
              </h2>
              <ul className="audio-group-items">
                {group.items.map((item) => {
                  const disabled = item.kind === 'other'
                  const playing = playingKey === item.key
                  const ariaText = `${item.text}${item.sub ? ` ${item.sub}` : ''}${
                    disabled ? '（不可播放）' : ''
                  }`
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        disabled={disabled}
                        className={`audio-row${playing ? ' is-playing' : ''}`}
                        onClick={() => play(item)}
                        aria-label={ariaText}
                      >
                        <span className="audio-row-text">{item.text}</span>
                        {item.sub && <span className="audio-row-sub">{item.sub}</span>}
                        <span className="audio-row-play" aria-hidden="true">
                          {playing ? '●' : '▶'}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
