import { useState } from 'react'
import { COVERAGE } from '../data/syllables'
import { computeReport, toneName } from '../game/report'
import { todayKey, type Progress } from '../game/progress'
import { speedDistribution } from '../game/mastery-distribution'

type Props = {
  progress: Progress
  onBack: () => void
  onReset: () => void
}

function makeGate() {
  const a = 6 + Math.floor(Math.random() * 4)
  const b = 6 + Math.floor(Math.random() * 4)
  return { a, b, answer: a * b }
}

function adviceFor(report: ReturnType<typeof computeReport>): string {
  if (report.total < 10) {
    return '练习样本还不多，先让孩子完成两三轮，再来看看哪些调型需要加练。'
  }

  const tones = report.byTone
    .filter((item) => item.total >= 2)
    .map((item) => ({ tone: item.tone, rate: item.correct / item.total }))
    .sort((a, b) => a.rate - b.rate)

  const weakest = tones[0]
  if (weakest && weakest.rate < 0.7) {
    return `${toneName(weakest.tone)}是目前最需要练的调型，正确率约 ${Math.round(weakest.rate * 100)}%。可以先听调型提示，再用慢速复听。`
  }

  const confusion = report.confusions[0]
  if (confusion) {
    return `孩子偶尔会把${toneName(confusion.target)}听成${toneName(confusion.chosen)}，建议对比两条调型的开头和结尾。`
  }

  return '整体比较稳定，可以逐步增加三拼和整体认读的比例，保持每天几分钟的短练习。'
}

export function Parent({ progress, onBack, onReset }: Props) {
  const [gate] = useState(makeGate)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [unlocked, setUnlocked] = useState(false)

  const report = computeReport(progress.attempts)
  const today = todayKey()
  const todayCount = progress.attempts.filter(
    (attempt) => todayKey(new Date(attempt.ts)) === today
  ).length
  const toneRows = [1, 2, 3, 4, 0].map((tone) => {
    const stat = report.byTone.find((item) => item.tone === tone)
    return stat ?? { tone, total: 0, correct: 0 }
  })
  const speed = speedDistribution(progress.attempts)
  const speedRows = [
    { key: 'first', label: '一次就答对', value: speed.first },
    { key: 'second', label: '第 2 次答对', value: speed.second },
    { key: 'third', label: '第 3 次答对', value: speed.third },
    { key: 'revealed', label: '全错被提示', value: speed.revealed },
    { key: 'unknown', label: '升级前记录', value: speed.unknown }
  ]

  function submitGate() {
    if (Number(input) === gate.answer) {
      setUnlocked(true)
      setError('')
      return
    }
    setError('答案不对，再算一次。')
    setInput('')
  }

  function reset() {
    if (!window.confirm('确定清空本机全部练习记录和勋章吗？此操作不可撤销。')) return
    onReset()
  }

  return (
    <div className="screen parent-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onBack} aria-label="返回首页">
          ←
        </button>
        <div className="play-progress">
          <div className="meta">
            <span>家长报告</span>
            <span>仅本机</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: '100%' }} />
          </div>
        </div>
      </header>

      {!unlocked ? (
        <section className="gate">
          <div className="lock" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="10" width="16" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </div>
          <h1>家长入口</h1>
          <p>
            这里会显示孩子的练习记录和薄弱调型。请先完成一道算术题，避免孩子误入。
          </p>
          <div className="question">
            {gate.a} × {gate.b} = ?
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              submitGate()
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              inputMode="numeric"
              autoComplete="off"
              aria-label="算术题答案"
              placeholder="输入答案"
            />
            <button className="primary-btn wide" type="submit" style={{ marginTop: 10 }}>
              进入报告
            </button>
          </form>
          {error && <p className="gate-error">{error}</p>}
          <p className="parent-note">这是软性入口，不是账号验证，也不会收集任何身份信息。</p>
        </section>
      ) : (
        <>
          <section className="result-hero parent-hero">
            <h1>学习报告</h1>
            <p className="result-sub">
              覆盖 {COVERAGE.bases} 个基本音节 · {COVERAGE.syllables} 个带调音节 · {COVERAGE.initials} 声母 ·{' '}
              {COVERAGE.finals} 韵母
            </p>
          </section>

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
          </div>

          <section className="parent-section">
            <div className="section-head">
              <h2>四个声调的掌握度</h2>
              <span>按首答统计</span>
            </div>
            <div className="parent-card">
              <div className="tone-bar-list">
                {toneRows.map((stat) => {
                  const percent = stat.total ? Math.round((stat.correct / stat.total) * 100) : 0
                  return (
                    <div key={stat.tone} className="tone-bar-item">
                      <div className="tone-bar-head">
                        <span className={`tone-${stat.tone}`}>{toneName(stat.tone)}</span>
                        <span>
                          {stat.total ? `${percent}% · ${stat.correct}/${stat.total}` : '暂无记录'}
                        </span>
                      </div>
                      <div className="tone-bar-track">
                        <div
                          className={`tone-bar-fill tone-${stat.tone}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="parent-section">
            <div className="section-head">
              <h2>容易出错的位置</h2>
              <span>出现错误的次数</span>
            </div>
            <div className="parent-card">
              <div className="key-group">
                <span className="key-title">声母</span>
                {report.topInitials.length > 0 ? (
                  <div className="key-list">
                    {report.topInitials.map((item) => (
                      <span key={item.key} className="key-pill">
                        {item.key} <strong>{item.wrong}</strong> 次
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="key-empty">暂时没有明显薄弱的声母。</p>
                )}
              </div>
              <div className="key-group">
                <span className="key-title">韵母</span>
                {report.topFinals.length > 0 ? (
                  <div className="key-list">
                    {report.topFinals.map((item) => (
                      <span key={item.key} className="key-pill">
                        {item.key} <strong>{item.wrong}</strong> 次
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="key-empty">暂时没有明显薄弱的韵母。</p>
                )}
              </div>
              <div className="key-group">
                <span className="key-title">声调混淆</span>
                {report.confusions.length > 0 ? (
                  <div className="key-list">
                    {report.confusions.map((item) => (
                      <span key={`${item.target}-${item.chosen}`} className="key-pill">
                        {toneName(item.target)} → {toneName(item.chosen)}{' '}
                        <strong>{item.count}</strong> 次
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="key-empty">还没有明显的声调混淆记录。</p>
                )}
              </div>
            </div>
          </section>

          <section className="parent-section">
            <div className="section-head">
              <h2>答题速度分布</h2>
              <span>最近 500 题 · 本设备数据</span>
            </div>
            <div className="parent-card">
              {speed.total === 0 ? (
                <p className="key-empty">还没有答题记录。</p>
              ) : (
                <div className="speed-list">
                  {speedRows.map((row) => {
                    const percent =
                      row.key === 'unknown'
                        ? 0
                        : speed.first + speed.second + speed.third + speed.revealed
                          ? Math.round(
                              (row.value /
                                (speed.first + speed.second + speed.third + speed.revealed)) *
                                100
                            )
                          : 0
                    return (
                      <div key={row.key} className="speed-item">
                        <span className="speed-label">{row.label}</span>
                        <span className="speed-value">{row.value}</span>
                        {row.key !== 'unknown' && (
                          <div className="speed-track">
                            <div className="speed-fill" style={{ width: `${percent}%` }} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="parent-section">
            <div className="section-head">
              <h2>下一步建议</h2>
            </div>
            <div className="advice">{adviceFor(report)}</div>
          </section>

          <section className="parent-section">
            <div className="parent-card">
              <p className="parent-note">
                统计使用每次作答的首答结果，答错后重试不计入首答正确率。练习数据只保存在当前浏览器，不包含姓名、声音或账号信息。
              </p>
              <button className="danger-btn" onClick={reset}>
                清空本机练习记录
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
