import type { HatStyle } from '../game/level'
import type { NpcMood } from '../game/npc'

type Props = {
  mood?: NpcMood
  size?: number
  className?: string
  hat?: HatStyle
  glasses?: string
  lens?: string
}

const GLASSES_LOOKS = ['round', 'square', 'gold'] as const
const LENS_LOOKS = ['wood', 'brass', 'gold'] as const

type GlassesLook = (typeof GLASSES_LOOKS)[number]
type LensLook = (typeof LENS_LOOKS)[number]

const FRAME_COLORS: Record<GlassesLook, string> = {
  round: '#2f9e8f',
  square: '#3f6fb5',
  gold: '#d9a427'
}

const HANDLE_COLORS: Record<LensLook, string> = {
  wood: '#8b5e3c',
  brass: '#c0873c',
  gold: '#d9a427'
}

function pick<T extends string>(value: string | undefined, looks: readonly T[], fallback: T): T {
  return value && looks.includes(value as T) ? (value as T) : fallback
}

export function Mascot({
  mood = 'idle',
  size = 96,
  className = '',
  hat = 'none',
  glasses = 'round',
  lens = 'wood'
}: Props) {
  const cheer = mood === 'cheer'
  const think = mood === 'think'
  const listen = mood === 'listen'
  const glassesLook = pick(glasses, GLASSES_LOOKS, 'round')
  const lensLook = pick(lens, LENS_LOOKS, 'wood')
  const frame = FRAME_COLORS[glassesLook]
  const handle = HANDLE_COLORS[lensLook]

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className={`mascot mood-${mood} ${className}`.trim()}
      role="img"
      aria-label="侦探助手调调"
    >
      <ellipse cx="70" cy="122" rx="40" ry="7" fill="#23384a" opacity="0.1" />

      {hat === 'none' && (
        <>
          <line x1="70" y1="18" x2="70" y2="7" stroke="#23384a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="70" cy="6" r="5" fill="#2f9e8f" stroke="#23384a" strokeWidth="2.5" />
        </>
      )}

      {listen && (
        <>
          <path d="M18 56 Q10 64 18 72" fill="none" stroke="#2f9e8f" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M122 56 Q130 64 122 72" fill="none" stroke="#2f9e8f" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      <path
        d="M70 16C97 16 116 37 116 65C116 96 96 116 70 116C44 116 24 96 24 65C24 37 43 16 70 16Z"
        fill="#f6b352"
        stroke="#23384a"
        strokeWidth="4"
      />
      <path
        d="M70 34C88 34 100 48 100 65C100 84 87 97 70 97C53 97 40 84 40 65C40 48 52 34 70 34Z"
        fill="#ffd89b"
        opacity="0.9"
      />

      {hat === 'cap' && (
        <g data-hat="cap">
          <path
            d="M34 38 Q38 16 70 16 Q102 16 106 38 Q70 30 34 38Z"
            fill="#2f9e8f"
            stroke="#23384a"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M102 34 Q122 34 124 44 Q100 45 96 38Z"
            fill="#2f9e8f"
            stroke="#23384a"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {hat === 'deerstalker' && (
        <g data-hat="deerstalker">
          <path
            d="M30 38 Q32 14 70 14 Q108 14 110 38 Q70 28 30 38Z"
            fill="#8b5e3c"
            stroke="#23384a"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M32 34 Q19 42 21 57 Q30 59 37 48Z"
            fill="#8b5e3c"
            stroke="#23384a"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M108 34 Q121 42 119 57 Q110 59 103 48Z"
            fill="#8b5e3c"
            stroke="#23384a"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M56 18 Q70 11 84 18" fill="none" stroke="#23384a" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {hat === 'crown' && (
        <g data-hat="crown">
          <path
            d="M42 34 L46 14 L58 26 L70 8 L82 26 L94 14 L98 34 Z"
            fill="#f2c14e"
            stroke="#23384a"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="8" r="3" fill="#e8654f" stroke="#23384a" strokeWidth="1.5" />
        </g>
      )}

      {cheer ? (
        <>
          <path d="M46 62 Q54 52 62 62" fill="none" stroke="#23384a" strokeWidth="4" strokeLinecap="round" />
          <path d="M78 62 Q86 52 94 62" fill="none" stroke="#23384a" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="70" cy="80" rx="11" ry="8" fill="#23384a" />
          <ellipse cx="70" cy="83" rx="6" ry="3.5" fill="#ef8a7e" />
        </>
      ) : think ? (
        <>
          <circle cx="54" cy="60" r="5" fill="#23384a" />
          <path d="M80 60 H94" fill="none" stroke="#23384a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="70" cy="82" r="5" fill="#23384a" />
        </>
      ) : (
        <>
          <circle cx="54" cy="60" r="6.5" fill="#23384a" />
          <circle cx="51.5" cy="57.5" r="2" fill="#ffffff" />
          <circle cx="86" cy="60" r="6.5" fill="#23384a" />
          <circle cx="83.5" cy="57.5" r="2" fill="#ffffff" />
          <path d="M62 80 Q70 87 78 80" fill="none" stroke="#23384a" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      <circle cx="38" cy="76" r="6" fill="#e8654f" opacity="0.35" />
      <circle cx="102" cy="76" r="6" fill="#e8654f" opacity="0.35" />

      <g data-glasses={glassesLook}>
        {glassesLook === 'square' ? (
          <>
            <rect
              x="42.5"
              y="49"
              width="23"
              height="21"
              rx="4"
              fill="#fffdf7"
              fillOpacity="0.28"
              stroke={frame}
              strokeWidth="3"
            />
            <rect
              x="74.5"
              y="49"
              width="23"
              height="21"
              rx="4"
              fill="#fffdf7"
              fillOpacity="0.28"
              stroke={frame}
              strokeWidth="3"
            />
            <path d="M65.5 58 H74.5" stroke={frame} strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle
              cx="54"
              cy="60"
              r="11"
              fill="#fffdf7"
              fillOpacity="0.28"
              stroke={frame}
              strokeWidth="3"
            />
            <circle
              cx="86"
              cy="60"
              r="11"
              fill="#fffdf7"
              fillOpacity="0.28"
              stroke={frame}
              strokeWidth="3"
            />
            <path
              d="M65 57 Q70 53 75 57"
              fill="none"
              stroke={frame}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        )}
        <path d="M42.5 55 L31 51" stroke={frame} strokeWidth="3" strokeLinecap="round" />
        <path d="M97.5 55 L109 51" stroke={frame} strokeWidth="3" strokeLinecap="round" />
        {glassesLook === 'gold' && (
          <path
            d="M93 45 l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z"
            fill="#f2c14e"
            stroke="#23384a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )}
      </g>

      <g transform="rotate(-18 110 96)" data-lens={lensLook}>
        <circle
          cx="110"
          cy="96"
          r="12"
          fill="#fffdf7"
          fillOpacity="0.65"
          stroke={lensLook === 'gold' ? '#d9a427' : '#23384a'}
          strokeWidth="4"
        />
        {lensLook === 'brass' && (
          <circle cx="110" cy="96" r="12" fill="none" stroke="#c0873c" strokeWidth="2" />
        )}
        {lensLook === 'gold' && (
          <path
            d="M110 89 l2.2 4.5 4.9.7-3.5 3.5.8 4.9-4.4-2.3-4.4 2.3.8-4.9-3.5-3.5 4.9-.7z"
            fill="#f2c14e"
            stroke="#23384a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        )}
        <line x1="118" y1="104" x2="128" y2="114" stroke={handle} strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
