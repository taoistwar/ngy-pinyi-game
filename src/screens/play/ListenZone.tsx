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
  return (
    <div className="listen-wrap">
      <div className="listen-zone">
        <button className="listen-btn" onClick={onPlay} disabled={disabled}>
          <SpeakerIcon />
          <span>{label}</span>
        </button>
        <button
          className="soft-btn square"
          onClick={onSlow}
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
