import type { RoundConfig } from '../game/adaptive'
import { CASE_BY_ID } from '../game/cases'
import { storyFor } from '../game/case-stories'
import { Mascot } from '../components/Mascot'

type Props = {
  config: RoundConfig
  onStart: (config: RoundConfig) => void
  onBack: () => void
}

export function CaseBrief({ config, onStart, onBack }: Props) {
  const item = config.caseId ? CASE_BY_ID.get(config.caseId) : undefined
  const story = storyFor(config.caseId)
  if (!item || !story) return null

  return (
    <div className="screen brief-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onBack} aria-label="返回">
          ←
        </button>
        <div className="brief-heading">
          <strong>
            {item.code} · {item.title}
          </strong>
          <span>{config.count} 题 · 约 1 分钟</span>
        </div>
        <Mascot size={52} className="brief-mascot" />
      </header>

      <section className="brief-card">
        <p className="brief-stamp">报案单</p>
        <strong className="brief-reporter">{story.reporter}</strong>
        <p className="brief-line">「{story.reporterLine}」</p>
        <p className="brief-text">{story.brief}</p>
        <p className="brief-note">{story.opening}</p>
      </section>

      <section className="brief-suspects">
        <h2>现场嫌疑人</h2>
        <ul className="suspect-row">
          {story.suspects.map((suspect) => (
            <li key={suspect.name}>
              <span className="suspect-face">{suspect.name.slice(0, 1)}</span>
              <strong>{suspect.name}</strong>
              <span className="suspect-look">{suspect.look}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="brief-actions">
        <button className="primary-btn wide" onClick={() => onStart(config)}>
          开始侦查
        </button>
        <button className="soft-btn wide" onClick={onBack}>
          返回地图
        </button>
      </div>

      <p className="footnote">首答答对会收集到线索卡，集齐线索就能在结案时指认真凶。</p>
    </div>
  )
}
