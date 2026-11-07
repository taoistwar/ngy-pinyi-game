import { useState } from 'react'
import { COVERAGE } from '../data/syllables'
import { FILTERS, type Filter, type RoundConfig } from '../game/adaptive'
import type { CaseDef } from '../game/cases'
import { DIFFICULTIES, type Difficulty } from '../game/difficulty'
import { levelFor, nextLevel } from '../game/level'
import { BADGES, isCaseBadge, isDailyDone, todayKey, type Progress } from '../game/progress'
import { computeReport } from '../game/report'
import { markTone } from '../game/tone'
import { upgradeSuggestion } from '../game/upgrade'
import { CaseMap } from '../components/CaseMap'
import { Mascot } from '../components/Mascot'

type Props = {
  progress: Progress
  onStart: (config: RoundConfig) => void
  onCase: (config: RoundConfig) => void
  onParent: () => void
  onAdventure?: (config: RoundConfig) => void
}

const SAMPLES = [
  markTone('ba', 1),
  markTone('chuang', 2),
  markTone('jiang', 3),
  markTone('yue', 4),
  markTone('shuang', 1),
  markTone('er', 2)
]

type TabId = 'today' | 'practice' | 'mine'

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'today', label: '今日' },
  { id: 'practice', label: '练习' },
  { id: 'mine', label: '我的' }
]

function BadgeGrid({
  badges,
  earned,
  className = ''
}: {
  badges: typeof BADGES
  earned: Set<string>
  className?: string
}) {
  return (
    <div className={`badge-grid ${className}`.trim()}>
      {badges.map((badge) => {
        const unlocked = earned.has(badge.id)
        return (
          <div
            key={badge.id}
            className={`badge-item ${unlocked ? 'is-earned' : 'is-locked'}`}
            title={badge.desc}
          >
            <span className="badge-dot">{unlocked ? '★' : '?'}</span>
            <span>{badge.label}</span>
          </div>
        )
      })}
    </div>
  )
}

export function Home({ progress, onStart, onCase, onParent, onAdventure }: Props) {
  const [tab, setTab] = useState<TabId>('today')
  const [filter, setFilter] = useState<Filter>('all')
  const [difficulty, setDifficulty] = useState<Difficulty>('normal')
  const report = computeReport(progress.attempts)
  const today = todayKey()
  const todayCount = progress.attempts.filter(
    (attempt) => todayKey(new Date(attempt.ts)) === today
  ).length
  const earned = new Set(progress.badges)
  const dailyDone = isDailyDone(progress)
  const badgeCount = BADGES.filter((badge) => earned.has(badge.id)).length
  const achievementBadges = BADGES.filter((badge) => !isCaseBadge(badge.id))
  const caseBadges = BADGES.filter((badge) => isCaseBadge(badge.id))
  const level = levelFor(badgeCount)
  const upgrade = nextLevel(level)
  const harder = upgradeSuggestion(progress.attempts, difficulty)

  function startMode(mode: 1 | 2 | 3) {
    onStart({
      mode,
      count: mode === 1 ? 10 : 8,
      filter: mode === 2 ? 'all' : filter,
      difficulty
    })
  }

  function startDaily() {
    onStart({ mode: 1, count: 5, filter: 'all', daily: true, difficulty })
  }

  function startCase(item: CaseDef) {
    onCase({
      mode: item.mode,
      count: item.count,
      filter: 'all',
      difficulty,
      caseId: item.id
    })
  }

  return (
    <div className="screen home-screen">
      <header className="home-header">
        <div className="brand">
          <span className="brand-mark">调</span>
          <div>
            <h1>声调侦探</h1>
            <p>听音辨调 · 拼音闯关</p>
          </div>
        </div>
        <button className="parent-entry" onClick={onParent}>
          家长
        </button>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">AI 听力陪练</span>
          <h2>把一个音，听成一条调。</h2>
          <p>
            跟着侦探调调，用耳朵抓住一声、二声、三声和四声。答错的音节会自己回来找你。
          </p>
          <button className="primary-btn" onClick={startDaily} disabled={dailyDone}>
            {dailyDone ? '今日侦查已完成' : '开始今日侦查'}
          </button>
          <span className="hero-meta">每日 5 题 · 约 1 分钟</span>
        </div>
        <Mascot size={104} className="hero-mascot" hat={level.hat} />
      </section>

      {tab === 'today' && (
        <div className="tab-pane" data-pane="today">
          <CaseMap stars={progress.caseStars} onStart={startCase} />

          {onAdventure && (
            <div className="section">
              <div className="section-head">
                <h2>声调冒险</h2>
                <span>横版平台闯关</span>
              </div>
              <button
                className="mode-card mode-adventure"
                onClick={() => onAdventure({ mode: 1, count: 3, filter, difficulty })}
              >
                <span className="mode-index">★</span>
                <div className="mode-copy">
                  <h3>声调冒险</h3>
                  <p>跳跃踩怪、收集金币，听音打开音叉门，冲过终点旗帜。</p>
                  <span className="mode-meta">3 音叉门 · 横版平台</span>
                </div>
                <span className="mode-arrow">→</span>
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'practice' && (
        <div className="tab-pane" data-pane="practice">
          <div className="coverage">
            <div className="coverage-item">
              <strong>{COVERAGE.initials}</strong>
              <span>声母</span>
            </div>
            <div className="coverage-item">
              <strong>{COVERAGE.finals}</strong>
              <span>韵母</span>
            </div>
            <div className="coverage-item">
              <strong>{COVERAGE.bases}</strong>
              <span>基本音节</span>
            </div>
            <div className="coverage-item">
              <strong>{COVERAGE.syllables}</strong>
              <span>带调音节</span>
            </div>
          </div>

          <div className="sample-row" aria-label="覆盖示例">
            <span>例如</span>
            {SAMPLES.map((sample) => (
              <i key={sample}>{sample}</i>
            ))}
          </div>

          <section className="section">
            <div className="section-head">
              <h2>选择练习范围</h2>
              <span>词语关不按范围筛选</span>
            </div>
            <div className="chip-row">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  className={`chip ${filter === item.id ? 'is-active' : ''}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2>选择答题节奏</h2>
              <span>{DIFFICULTIES.find((item) => item.id === difficulty)?.desc}</span>
            </div>
            <div className="chip-row">
              {DIFFICULTIES.map((item) => (
                <button
                  key={item.id}
                  className={`chip ${difficulty === item.id ? 'is-active' : ''}`}
                  onClick={() => setDifficulty(item.id)}
                  title={item.desc}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {harder && (
              <button className="upgrade-hint" onClick={() => setDifficulty(harder)}>
                最近表现不错，试试{DIFFICULTIES.find((item) => item.id === harder)?.label}？
              </button>
            )}
          </section>

          <section className="section">
            <div className="section-head">
              <h2>侦查任务</h2>
              <span>随时开始</span>
            </div>
            <div className="mode-list">
              <button className="mode-card mode-1" onClick={() => startMode(1)}>
                <span className="mode-index">01</span>
                <div className="mode-copy">
                  <h3>单音节辨调</h3>
                  <p>听一个音节，从四条调型里选出正确的那条。</p>
                  <span className="mode-meta">10 题 · 辨声调</span>
                </div>
                <span className="mode-arrow">→</span>
              </button>

              <button className="mode-card mode-2" onClick={() => startMode(2)}>
                <span className="mode-index">02</span>
                <div className="mode-copy">
                  <h3>词语辨调</h3>
                  <p>听一个词语，给每个字标上声调，顺带认识轻声。</p>
                  <span className="mode-meta">8 题 · 标声调</span>
                </div>
                <span className="mode-arrow">→</span>
              </button>

              <button className="mode-card mode-3" onClick={() => startMode(3)}>
                <span className="mode-index">03</span>
                <div className="mode-copy">
                  <h3>听音拼写</h3>
                  <p>听音节，拼出声母、介母、韵母和声调。</p>
                  <span className="mode-meta">8 题 · 拼结构</span>
                </div>
                <span className="mode-arrow">→</span>
              </button>
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <h2>调调怎么陪你练</h2>
              <span>只提示，不代答</span>
            </div>
            <div className="ai-notes">
              <div className="ai-note">
                <strong>错题加权</strong>
                <p>答错的音节会更快再出现，熟练的少打扰。</p>
              </div>
              <div className="ai-note">
                <strong>分层提示</strong>
                <p>从复听、听调型到公布答案，一步步来。</p>
              </div>
              <div className="ai-note">
                <strong>本机记录</strong>
                <p>练习数据留在设备里，家长报告随时看。</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === 'mine' && (
        <div className="tab-pane" data-pane="mine">
          <section className="section">
            <div className="section-head">
              <h2>我的侦查记录</h2>
              <button className="text-btn" onClick={onParent}>
                家长报告
              </button>
            </div>
            <div className="level-strip">
              <div className="level-copy">
                <strong>{level.label}</strong>
                <span>
                  {upgrade ? `再获得 ${upgrade.minBadges - badgeCount} 枚徽章升级` : '徽章已集齐'}
                </span>
              </div>
              <span className="level-count">
                {badgeCount} / {BADGES.length}
              </span>
            </div>

            <div className="stats-grid">
              <div className="stat-box">
                <strong>{report.total}</strong>
                <span>累计练习</span>
              </div>
              <div className="stat-box">
                <strong>{report.total ? Math.round(report.rate * 100) : 0}%</strong>
                <span>首答正确</span>
              </div>
              <div className="stat-box">
                <strong>{todayCount}</strong>
                <span>今日练习</span>
              </div>
              <div className="stat-box">
                <strong>{progress.score}</strong>
                <span>累计积分</span>
              </div>
            </div>

            <p className="badge-subhead">侦查成就</p>
            <BadgeGrid badges={achievementBadges} earned={earned} />
            <p className="badge-subhead">案件徽章</p>
            <BadgeGrid badges={caseBadges} earned={earned} className="case-badge-grid" />
          </section>
        </div>
      )}

      <p className="footnote">
        音频优先读取录音文件，缺失时使用浏览器语音合成。练习数据只保存在本机，不上传儿童个人信息。
      </p>

      <nav className="home-tabs" role="tablist" aria-label="首页分区">
        {TABS.map((item) => (
          <button
            key={item.id}
            role="tab"
            className={`home-tab ${tab === item.id ? 'is-active' : ''}`}
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
