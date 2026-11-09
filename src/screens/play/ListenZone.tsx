import { useEffect, useRef, useState } from 'react'

const PULSE_MS = 1100

function SpeakerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 6a8 8 0 0 1 0 12" />
    </svg>
  )
}

export function ListenZone({
  onPlay,
  onSlow,
  label = '播放声音',
  disabled = false,
  hint
}: {
  onPlay: () => void
  onSlow: () => void
  label?: string
  disabled?: boolean
  hint?: string | null
}) {
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    []
  )

  function trigger(handler: () => void) {
    if (disabled) return
    handler()
    setPlaying(true)
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPlaying(false), PULSE_MS)
  }

  return (
    <div className={`listen-wrap ${playing ? 'is-playing' : ''}`.trim()}>
      <div className="listen-zone">
        <div className="listen-disc">
          <span className="listen-ripple" aria-hidden="true" />
          <button className="listen-btn" onClick={() => trigger(onPlay)} disabled={disabled}>
            <SpeakerIcon />
            <span className="listen-label">{label}</span>
            <span className="listen-waves" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
        <button
          className="soft-btn square slow-btn"
          onClick={() => trigger(onSlow)}
          aria-label="慢速播放"
          disabled={disabled}
        >
          慢速
        </button>
      </div>
      {hint && <p className="listen-hint">{hint}</p>}
    </div>
  )
}
