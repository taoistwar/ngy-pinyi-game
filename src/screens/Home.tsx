import { useState } from 'react'
import { COVERAGE } from '../data/syllables'
import { FILTERS, type Filter, type RoundConfig } from '../game/adaptive'
import type { CaseDef } from '../game/cases'
import { dailyCase } from '../game/daily'
import { DIFFICULTIES, type Difficulty } from '../game/difficulty'
import { levelFor, nextLevel } from '../game/level'
import { MOLE_TURNS } from '../game/mole'
import { BADGES, gearStats, isCaseBadge, isDailyDone, todayKey, type Progress } from '../game/progress'
import { activeMasteryCount } from '../game/mastery'
import { looksFor, type GearSlot } from '../game/gear'
import { computeReport } from '../game/report'
import { currentStreak, streakTitle } from '../game/streak'
import { markTone } from '../game/tone'
import { upgradeSuggestion } from '../game/upgrade'
import { CaseMap } from '../components/CaseMap'
import { DailyCaseBoard } from '../components/DailyCaseBoard'
import { GearPanel } from '../components/GearPanel'
import { Mascot } from '../components/Mascot'

type Props = {
  progress: Progress
  onStart: (config: RoundConfig) => void
  onCase: (config: RoundConfig) => void
  onParent: () => void
  onEquip: (slot: GearSlot, id: string) => void
  onAdventure?: (config: RoundConfig) => void
  onMinigame?: (config: RoundConfig) => void
  onAudioReview?: () => void
}

const SAMPLES = [
  markTone('ba', 1),
  markTone('chuang', 2),
  markTone('jiang', 3),
  markTone('yue', 4),
  markTone('shuang', 1),
  markTone('er', 2)
]

const DAILY_COUNT = 5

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

export function Home({ progress, onStart, onCase, onParent, onEquip, onAdventure, onMinigame, onAudioReview }: Props) {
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
  const daily = dailyCase(today)
  const badgeCount = BADGES.filter((badge) => earned.has(badge.id)).length
  const achievementBadges = BADGES.filter((badge) => !isCaseBadge(badge.id))
  const caseBadges = BADGES.filter((badge) => isCaseBadge(badge.id))
  const level = levelFor(badgeCount)
  const upgrade = nextLevel(level)
  const harder = upgradeSuggestion(progress.attempts, difficulty)
  const streak = currentStreak(progress.dailyStreak, progress.lastDaily, today)
  const stats = gearStats(progress)
  const gear = looksFor(progress.equipped)

  function startMode(mode: 1 | 2 | 3) {
    onStart({
      mode,
      count: mode === 1 ? 10 : 8,
      filter: mode === 2 ? 'all' : filter,
      difficulty
    })
  }

  function startMastery() {
    onStart({
      mode: 1,
      count: 10,
      filter: 'all',
      difficulty,
      mastery: true
    })
  }

  function startDaily() {
    onCase({
      mode: 1,
      count: DAILY_COUNT,
      filter: 'all',
      daily: true,
      storyId: daily.id,
      difficulty
    })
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
            {dailyDone ? '今日悬案已完成' : '开始今日悬案'}
          </button>
          <span className="hero-meta">每日一场悬案 · 5 题 · 约 1 分钟</span>
          <span className={`streak-pill ${streak > 0 ? 'is-live' : ''}`.trim()}>
            {streakTitle(streak)}
          </span>
        </div>
        <Mascot
          size={104}
          className="hero-mascot"
          hat={level.hat}
          glasses={gear.glasses}
          lens={gear.lens}
        />
      </section>

      {tab === 'today' && (
        <div className="tab-pane" data-pane="today">
          <section className={`daily-case ${dailyDone ? 'is-solved' : ''}`}>
            <div className="section-head">
              <h2>今日悬案</h2>
              <span>
                {daily.def.code} · {daily.def.title}
              </span>
            </div>
            <DailyCaseBoard
              daily={daily}
              solved={dailyDone}
              questionCount={DAILY_COUNT}
              onStart={startDaily}
              hat={level.hat}
              glasses={gear.glasses}
              lens={gear.lens}
            />
          </section>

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

          {onMinigame && (
            <div className="section">
              <div className="section-head">
                <h2>小游戏</h2>
                <span>听音快手 · 计入积分</span>
              </div>
              <button
                className="mode-card mode-minigame"
                onClick={() => onMinigame({ mode: 1, count: MOLE_TURNS, filter, difficulty })}
              >
                <span className="mode-index">★</span>
                <div className="mode-copy">
                  <h3>声调打地鼠</h3>
                  <p>听一声，敲出同调的那只地鼠，连对越多加越多。</p>
                  <span className="mode-meta">{MOLE_TURNS} 只 · 跟练习范围与节奏</span>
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
                  <p>听一个音节，用手指把音高的走向画出来。</p>
                  <span className="mode-meta">10 题 · 画调型</span>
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

              {activeMasteryCount(progress.mastery ?? {}) >= 5 && (
                <button className="mode-card mode-mastery" onClick={startMastery}>
                  <span className="mode-index">★</span>
                  <div className="mode-copy">
                    <h3>调调的挑战</h3>
                    <p>专门练你最近多试了几次才对的地方。</p>
                    <span className="mode-meta">
                      {activeMasteryCount(progress.mastery ?? {})} 处待加强 · 10 题
                    </span>
                  </div>
                  <span className="mode-arrow">→</span>
                </button>
              )}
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

          {onAudioReview && (
            <div className="section">
              <button className="mode-card" onClick={onAudioReview}>
                <span className="mode-index">♪</span>
                <div className="mode-copy">
                  <h3>音频检查</h3>
                  <p>按声母分类列出全部录音，逐个点放，检查哪些已经学会。</p>
                </div>
                <span className="mode-arrow">→</span>
              </button>
            </div>
          )}

          <GearPanel stats={stats} equipped={progress.equipped} onEquip={onEquip} />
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
