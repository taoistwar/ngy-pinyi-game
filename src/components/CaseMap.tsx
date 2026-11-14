import { CASES, isCaseUnlocked, type CaseDef } from '../game/cases'
import { storyFor } from '../game/case-stories'

type Props = {
  stars: Record<string, number>
  onStart: (item: CaseDef) => void
}

function CaseSilhouette() {
  return (
    <svg
      className="case-silhouette"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 22 Q16 8 32 8 Q48 8 50 22 Q32 16 14 22 Z" fill="currentColor" />
      <circle cx="32" cy="34" r="12" fill="currentColor" />
      <path d="M10 60 Q12 46 32 46 Q52 46 54 60 Z" fill="currentColor" />
    </svg>
  )
}

function CaseCard({
  item,
  stars,
  onStart
}: {
  item: CaseDef
  stars: Record<string, number>
  onStart: (item: CaseDef) => void
}) {
  const earned = stars[item.id] ?? 0
  const unlocked = isCaseUnlocked(item.id, stars)
  const story = storyFor(item.id)

  return (
    <button
      type="button"
      className={`case-card ${unlocked ? 'is-open' : 'is-locked'}`}
      onClick={() => onStart(item)}
      disabled={!unlocked}
      aria-label={`${item.code} ${item.title}${unlocked ? '' : '（未解锁）'}`}
    >
      <span className="case-code">{item.code}</span>
      <strong>{item.title}</strong>
      <span className="case-desc">{item.desc}</span>
      <span className="case-foot">
        <span className="case-stars">
          {unlocked ? `${'★'.repeat(earned)}${'☆'.repeat(3 - earned)}` : '未解锁'}
        </span>
        <span className="case-count">{unlocked ? `${item.count} 题` : ''}</span>
      </span>
      {unlocked && story && (
        <span className="case-card-emoji" aria-hidden="true">
          {story.emoji}
        </span>
      )}
      {!unlocked && <CaseSilhouette />}
    </button>
  )
}

export function CaseMap({ stars, onStart }: Props) {
  const main = CASES.filter((item) => item.kind === 'main')
  const special = CASES.filter((item) => item.kind === 'special')

  return (
    <section className="section case-map">
      <div className="section-head">
        <h2>案件地图</h2>
        <span>通关一案，解锁一案</span>
      </div>
      <div className="case-row">
        {main.map((item) => (
          <CaseCard key={item.id} item={item} stars={stars} onStart={onStart} />
        ))}
      </div>
      <p className="case-subhead">专项训练</p>
      <div className="case-row">
        {special.map((item) => (
          <CaseCard key={item.id} item={item} stars={stars} onStart={onStart} />
        ))}
      </div>
    </section>
  )
}
