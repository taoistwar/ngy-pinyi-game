import { useEffect, useState } from 'react'
import { starsFor } from '../game/report'
import { playChestOpen } from '../game/audio'
import { CASE_BY_ID } from '../game/cases'
import { cluesEarned, storyFor } from '../game/case-stories'
import type { RoundSummary } from '../game/round'
import { CaseClosing } from '../components/CaseClosing'
import { Celebration } from '../components/Celebration'
import { Mascot } from '../components/Mascot'

type Props = {
  summary: RoundSummary
  totalScore: number
  onReplay: () => void
  onHome: () => void
}

const MODE_LABELS: Record<1 | 2 | 3, string> = {
  1: '单音节辨调',
  2: '词语辨调',
  3: '听音拼写'
}

const MESSAGES = [
  '别灰心，调调陪你再听一轮，先抓住声音的尾巴。',
  '已经抓到线索了，多听几次，调型会越来越清楚。',
  '很接近了，再听一遍结尾，下一次就能全对。',
  '神探之眼！四个声调都逃不过你的耳朵。'
]

function Star({ on }: { on: boolean }) {
  return (
    <svg className={`star ${on ? 'on' : 'off'}`} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"
        fill="currentColor"
      />
    </svg>
  )
}

export function Result({ summary, totalScore, onReplay, onHome }: Props) {
  const total = summary.results.length
  const correct = summary.results.filter((result) => result.correct).length
  const rate = total ? correct / total : 0
  const stars = starsFor(rate)
  const wrong = summary.results.filter((result) => !result.correct)
  const mode = summary.config.mode
  const item = summary.config.caseId ? CASE_BY_ID.get(summary.config.caseId) : undefined
  const story = storyFor(summary.config.caseId)
  const cluesFound = story ? cluesEarned(correct, total, story.clues.length) : 0
  const [chestOpen, setChestOpen] = useState(false)

  useEffect(() => {
    if (stars < 1) return
    const timer = window.setTimeout(() => {
      setChestOpen(true)
      playChestOpen()
    }, 450)
    return () => window.clearTimeout(timer)
  }, [stars])

  return (
    <div className="screen result-screen">
      <header className="play-header">
        <button className="icon-btn" onClick={onHome} aria-label="返回首页">
          ←
        </button>
        <div className="play-progress">
          <div className="meta">
            <span>侦查报告</span>
            <span>{MODE_LABELS[mode]}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: '100%' }} />
          </div>
        </div>
      </header>

      <section className="result-hero">
        <Mascot mood={stars >= 2 ? 'cheer' : 'encourage'} size={92} />
        <div className="star-row" aria-label={`获得 ${stars} 星`}>
          {[1, 2, 3].map((slot) => (
            <Star key={slot} on={slot <= stars} />
          ))}
        </div>
        <div className="result-rate">{Math.round(rate * 100)}%</div>
        <p className="result-sub">
          本局 {total} 题 · 首答正确 {correct} 题
        </p>
        <p className="result-score">本局得分 {summary.score} 分</p>
        <p className="result-total">累计积分 {totalScore}</p>
        <p className="result-message">{MESSAGES[stars]}</p>
        {summary.config.daily && <span className="daily-done">今日侦查打卡完成</span>}
      </section>

      <section className="review">
        <h2>{wrong.length > 0 ? '需要再听一次' : '全对，没有漏掉的线索'}</h2>

        {wrong.length > 0 ? (
          <ul className="review-list">
            {wrong.map((item) => (
              <li key={item.id} className="review-item">
                <span className="review-label">{item.label}</span>
                <span className="review-exp">{item.expected}</span>
                <span className="review-chosen">
                  {item.timedOut ? '超时后作答' : `你选：${item.chosen}`}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="review-empty">
            每个音都听准了。可以换一个练习范围，或者去挑战更难的听音拼写。
          </p>
        )}
      </section>

      {story && item && (
        <CaseClosing code={item.code} title={item.title} story={story} cluesFound={cluesFound} />
      )}

      <div className="result-actions">
        <button className="primary-btn wide" onClick={onReplay}>
          再来一局
        </button>
        <button className="soft-btn wide" onClick={onHome}>
          返回首页
        </button>
      </div>

      <p className="footnote">本局成绩已保存到本机，可在首页的家长报告中查看薄弱声调。</p>

      {stars >= 1 && (
        <div className={`chest-overlay ${chestOpen ? 'is-open' : ''}`} aria-hidden="true">
          <div className="chest">
            <div className="chest-lid" />
            <div className="chest-body">
              <span className="chest-star">★</span>
              <span className="chest-star">★</span>
              <span className="chest-star">★</span>
            </div>
          </div>
        </div>
      )}
      {summary.config.daily && <Celebration key="daily" message="今日侦查完成！" />}
    </div>
  )
}
