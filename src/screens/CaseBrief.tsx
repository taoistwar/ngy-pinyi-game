import type { RoundConfig } from '../game/adaptive'
import { CASE_BY_ID, type CaseId } from '../game/cases'
import { storyFor } from '../game/case-stories'
import { DailyCaseBoard } from '../components/DailyCaseBoard'
import { Mascot } from '../components/Mascot'

type Props = {
  config: RoundConfig
  onStart: (config: RoundConfig) => void
  onBack: () => void
}

export function CaseBrief({ config, onStart, onBack }: Props) {
  const storyId: CaseId | undefined = config.caseId ?? config.storyId
  const item = storyId ? CASE_BY_ID.get(storyId) : undefined
  const story = storyFor(storyId)
  if (!item || !story) return null

  const daily = Boolean(config.daily)

  return (
    <div className="screen brief-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onBack} aria-label="返回">
          ←
        </button>
        <div className="brief-heading">
          <strong>{daily ? `今日悬案 · ${item.code}` : `${item.code} · ${item.title}`}</strong>
          <span>
            {daily ? `${item.title} · 每日 5 题` : `${config.count} 题 · 约 1 分钟`}
          </span>
        </div>
        <Mascot size={52} className="brief-mascot" />
      </header>

      <DailyCaseBoard
        daily={{ id: item.id, def: item, story }}
        solved={false}
        questionCount={config.count}
        onStart={() => onStart(config)}
        ctaLabel="开始侦查"
        stampLabel={daily ? '今日悬案' : '报案单'}
        detail
      />

      <div className="brief-actions">
        <button className="soft-btn wide" onClick={onBack}>
          {daily ? '返回首页' : '返回地图'}
        </button>
      </div>
    </div>
  )
}