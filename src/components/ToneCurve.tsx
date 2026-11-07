import { TONE_PATHS, toneClass } from '../game/tone'

export function ToneCurve({ tone, className = '' }: { tone: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 120 56"
      className={`tone-curve ${toneClass(tone)} ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 10 L110 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 5"
        opacity="0.16"
      />
      <path
        d={TONE_PATHS[tone] ?? TONE_PATHS[1]}
        fill="none"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
