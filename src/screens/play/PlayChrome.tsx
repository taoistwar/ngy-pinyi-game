import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Celebration } from '../../components/Celebration'
import { playFanfare } from '../../game/audio'
import { celebrationFor } from '../../game/combo'

const MODE_LABELS: Record<1 | 2 | 3, string> = {
  1: '单音节辨调',
  2: '词语辨调',
  3: '听音拼写'
}

export function PlayChrome({
  index,
  total,
  mode,
  combo = 0,
  clues = null,
  score = 0,
  onExit,
  children,
  footer
}: {
  index: number
  total: number
  mode: 1 | 2 | 3
  combo?: number
  clues?: { found: number; total: number } | null
  score?: number
  onExit: () => void
  children: ReactNode
  footer: ReactNode
}) {
  const percent = total > 0 ? Math.round(((index + 1) / total) * 100) : 0
  const [fanfare, setFanfare] = useState<{ message: string; key: number } | null>(null)
  // 补弱项每题都会重挂子关卡，只有轮次首题需要开场横幅。
  const [intro, setIntro] = useState(index === 0)
  const prevCombo = useRef(combo)

  useEffect(() => {
    const timer = window.setTimeout(() => setIntro(false), 1500)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (combo <= prevCombo.current) {
      prevCombo.current = combo
      return
    }
    prevCombo.current = combo
    const message = celebrationFor(combo)
    if (!message) return
    setFanfare({ message, key: combo })
    playFanfare()
  }, [combo])

  return (
    <div className="screen play-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onExit} aria-label="退出本局">
          ←
        </button>
        <div className="play-progress">
          <div className="meta">
            <span>
              第 {index + 1} / {total} 题
            </span>
            <span className="score-chip" aria-label={`本局得分 ${score}`}>
              <i aria-hidden="true">★</i>
              {score}
            </span>
            <span key={combo} className={combo >= 2 ? 'combo' : undefined}>
              {combo >= 2 ? `连对 ${combo} 题` : MODE_LABELS[mode]}
            </span>
          </div>
          <div
            className="stage-track"
            role="progressbar"
            aria-label={`第 ${index + 1} / ${total} 题`}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {Array.from({ length: total }, (_, slot) => (
              <span
                key={slot}
                aria-hidden="true"
                className={`stage-node ${slot < index ? 'is-done' : ''} ${
                  slot === index ? 'is-current' : ''
                }`}
              />
            ))}
          </div>
          {clues && clues.total > 0 && (
            <div className="clue-track" aria-label={`已收集 ${clues.found} 条线索`}>
              {Array.from({ length: clues.total }, (_, slot) => (
                <span
                  key={slot}
                  className={`clue-dot ${slot < clues.found ? 'is-found' : ''} ${
                    slot === clues.found - 1 ? 'is-new' : ''
                  }`}
                >
                  {slot < clues.found ? '★' : ''}
                </span>
              ))}
              <span className="clue-count">
                线索 {clues.found} / {clues.total}
              </span>
            </div>
          )}
        </div>
      </header>
      <div className="play-body">{children}</div>
      <footer className="play-footer">{footer}</footer>
      {intro && (
        <div className="stage-banner" aria-hidden="true">
          <strong>{MODE_LABELS[mode]}</strong>
          <span>开始侦查</span>
        </div>
      )}
      {fanfare && (
        <Celebration
          key={fanfare.key}
          message={fanfare.message}
          onDone={() => setFanfare(null)}
        />
      )}
    </div>
  )
}
