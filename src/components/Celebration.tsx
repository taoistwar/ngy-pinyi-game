import { useEffect, useRef, useState } from 'react'

const PIECE_COLORS = ['var(--blue)', 'var(--orange)', 'var(--green)', 'var(--red)', 'var(--amber)']

type Props = {
  message: string
  onDone?: () => void
}

export function Celebration({ message, onDone }: Props) {
  const [leaving, setLeaving] = useState(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 1300)
    const doneTimer = window.setTimeout(() => onDoneRef.current?.(), 1700)
    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(doneTimer)
    }
  }, [])

  return (
    <div className={`celebration ${leaving ? 'is-leaving' : ''}`} role="status">
      <div className="celebration-burst" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => {
          const rad = ((i * 360) / 14 + 8) * (Math.PI / 180)
          const dist = 70 + (i % 4) * 22
          return (
            <span
              key={i}
              style={{
                '--dx': `${Math.cos(rad) * dist}px`,
                '--dy': `${Math.sin(rad) * dist - 30}px`,
                '--rot': `${(i % 3 - 1) * 200}deg`,
                '--piece-color': PIECE_COLORS[i % PIECE_COLORS.length],
                '--piece-delay': `${(i % 5) * 0.04}s`
              } as React.CSSProperties}
            />
          )
        })}
      </div>
      <p className="celebration-message">{message}</p>
    </div>
  )
}
