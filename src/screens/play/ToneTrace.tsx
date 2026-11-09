import { useRef, useState } from 'react'
import { CONTOUR_TONES, FLAT_SPAN, matchTone, shapeOf } from '../../game/trace'
import type { ContourTone, TraceSample } from '../../game/trace'
import { TONE_NAMES, TONE_SYMBOLS } from '../../game/tone'

const PAD = 12
const SIZE = 100

type Pair = [number, number]

function toPairs(points: TraceSample[]): Pair[] {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const minX = Math.min(...xs)
  const spanX = Math.max(...xs) - minX || 1
  const minY = Math.min(...ys)
  const spanY = Math.max(...ys) - minY
  const flat = spanY < FLAT_SPAN

  return points.map((point) => {
    const x = PAD + ((point.x - minX) / spanX) * (SIZE - PAD * 2)
    // 音高 0–1（1 最高），SVG 的 y 向下，所以要反过来
    const pitch = flat ? 0.5 : 1 - (point.y - minY) / spanY
    return [x, PAD + (1 - pitch) * (SIZE - PAD * 2)]
  })
}

function polyline(pairs: Pair[]): string {
  return pairs.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
}

function guideOf(tone: ContourTone): string {
  return polyline(
    shapeOf(tone).map((point) => [
      PAD + point.x * (SIZE - PAD * 2),
      PAD + (1 - point.y) * (SIZE - PAD * 2)
    ])
  )
}

export function ToneTrace({
  disabled,
  showGuides,
  answer,
  outcome,
  onTrace
}: {
  disabled: boolean
  showGuides: boolean
  answer: ContourTone
  outcome: { tone: ContourTone; correct: boolean } | null
  onTrace: (tone: ContourTone) => void
}) {
  const [points, setPoints] = useState<TraceSample[]>([])
  const [tooShort, setTooShort] = useState(false)
  const anchor = useRef<{ x: number; y: number } | null>(null)
  // 手指连续移动时 React 会合批，setState 的闭包拿到的是旧数组，所以用 ref 攒点
  const trail = useRef<TraceSample[]>([])

  function down(event: React.PointerEvent<HTMLDivElement>) {
    if (disabled) return
    anchor.current = { x: event.clientX, y: event.clientY }
    trail.current = [{ x: 0, y: 0 }]
    setPoints(trail.current)
    setTooShort(false)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function move(event: React.PointerEvent<HTMLDivElement>) {
    const origin = anchor.current
    if (!origin || disabled) return
    trail.current = [
      ...trail.current,
      { x: event.clientX - origin.x, y: event.clientY - origin.y }
    ]
    setPoints(trail.current)
  }

  function up(event: React.PointerEvent<HTMLDivElement>) {
    const origin = anchor.current
    if (!origin || disabled) return
    anchor.current = null

    const drawn = [
      ...trail.current,
      { x: event.clientX - origin.x, y: event.clientY - origin.y }
    ]
    const match = matchTone(drawn)
    if (!match) {
      trail.current = []
      setPoints([])
      setTooShort(true)
      return
    }
    trail.current = drawn
    setPoints(drawn)
    onTrace(match.tone)
  }

  const state = outcome ? (outcome.correct ? 'is-correct' : 'is-wrong') : ''

  return (
    <div
      className={`tone-trace tone-${answer} ${state} ${disabled ? 'is-locked' : ''}`}
      role="application"
      aria-label="按住屏幕，跟着听到的调子画一条线"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <svg
        className="trace-canvas"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g className="trace-grid">
          <line x1="0" y1="33" x2="100" y2="33" />
          <line x1="0" y1="66" x2="100" y2="66" />
          <line x1="33" y1="0" x2="33" y2="100" />
          <line x1="66" y1="0" x2="66" y2="100" />
        </g>

        {showGuides &&
          CONTOUR_TONES.map((tone) => (
            <polyline
              key={tone}
              className={`trace-guide tone-${tone} ${
                disabled && tone === answer ? 'is-answer' : ''
              }`}
              points={guideOf(tone)}
              vectorEffect="non-scaling-stroke"
            />
          ))}

        {points.length > 1 && (
          <polyline
            className="trace-line"
            points={polyline(toPairs(points))}
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      <span className="trace-axis trace-axis-high" aria-hidden="true">
        高
      </span>
      <span className="trace-axis trace-axis-low" aria-hidden="true">
        低
      </span>

      {outcome && (
        <span className={`trace-verdict tone-${outcome.tone}`}>
          你画的 {TONE_SYMBOLS[outcome.tone]} {TONE_NAMES[outcome.tone]}
        </span>
      )}

      {!outcome && (
        <p className="trace-caption">
          {tooShort ? '太短啦，从左边划到右边再来一次' : '按住屏幕，跟着声音的高低画一条线'}
        </p>
      )}
    </div>
  )
}
