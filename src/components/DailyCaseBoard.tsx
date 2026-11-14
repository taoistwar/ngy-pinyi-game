import { useState } from 'react'
import type { DailyCase } from '../game/daily'
import type { HatStyle } from '../game/level'
import { speakNpc } from '../game/audio'
import { Mascot } from './Mascot'

type Props = {
  daily: DailyCase
  solved: boolean
  questionCount: number
  onStart: () => void
  hat?: HatStyle
  glasses?: string
  lens?: string
  ctaLabel?: string
  stampLabel?: string
  detail?: boolean
}

export function DailyCaseBoard({
  daily,
  solved,
  questionCount,
  onStart,
  hat = 'none',
  glasses = 'round',
  lens = 'wood',
  ctaLabel,
  stampLabel,
  detail = false
}: Props) {
  const { def, story } = daily
  const [viewed, setViewed] = useState<number[]>([])
  const [active, setActive] = useState<number | null>(null)
  const total = story.suspects.length
  const allViewed = viewed.length === total
  const activeSuspect = active === null ? null : story.suspects[active]

  function inspect(index: number) {
    setActive(index)
    setViewed((prev) => (prev.includes(index) ? prev : [...prev, index]))
    const suspect = story.suspects[index]
    speakNpc(`${suspect.name}，${suspect.look}`)
  }

  const guide = solved
    ? '今天的案子破啦！明天再来接新案子。'
    : allViewed
      ? '嫌疑人都查完啦！出发破案吧！'
      : viewed.length === 0
        ? '小侦探，先听报案，再点一点嫌疑人！'
        : `还差 ${total - viewed.length} 个嫌疑人没查，继续！`

  return (
    <div className={`case-board-wrap ${solved ? 'is-solved' : ''}`.trim()}>
      <span className="case-board-folder">📁 案件档案 · {def.code}</span>
      <div className="case-board">
        <span className="case-board-stamp">{solved ? '已破案' : (stampLabel ?? '待侦破')}</span>

        <div className="case-board-guide">
          <Mascot
            size={56}
            className="case-board-mascot"
            mood={solved || allViewed ? 'cheer' : 'think'}
            hat={hat}
            glasses={glasses}
            lens={lens}
          />
          <p className="case-board-tip" role="status">
            {guide}
          </p>
        </div>

        <div className="case-board-report">
          <div className="case-board-report-head">
            <span className="case-board-scene" aria-hidden="true">
              {story.emoji}
            </span>
            <strong className="case-board-reporter">{story.reporter}</strong>
            <button
              type="button"
              className="case-board-listen"
              onClick={() => speakNpc(`${story.reporterLine}${story.brief}`)}
            >
              🔊 听报案
            </button>
          </div>
          <p className="case-board-line">「{story.reporterLine}」</p>
          {detail && (
            <>
              <p className="case-board-brief">{story.brief}</p>
              <p className="case-board-note">{story.opening}</p>
            </>
          )}
        </div>

        <div className="case-board-suspects">
          <div className="case-board-suspects-head">
            <span className="case-board-suspects-title">👆 谁可疑？点一点查一查</span>
            <span className={`case-board-count ${allViewed ? 'is-full' : ''}`.trim()}>
              已查 {viewed.length}/{total}
            </span>
          </div>
          <ul className="case-board-suspect-row">
            {story.suspects.map((suspect, index) => (
              <li key={suspect.name}>
                <button
                  type="button"
                  className={[
                    'case-board-suspect',
                    viewed.includes(index) ? 'is-viewed' : '',
                    active === index ? 'is-active' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => inspect(index)}
                  aria-pressed={active === index}
                >
                  <span className="case-board-suspect-face" aria-hidden="true">
                    {suspect.emoji}
                  </span>
                  <span className="case-board-suspect-name">{suspect.name}</span>
                  {viewed.includes(index) && (
                    <span className="case-board-suspect-check" aria-hidden="true">
                      🔍
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <p className="case-board-look" role="status" key={active ?? 'idle'}>
            {activeSuspect
              ? `${activeSuspect.emoji} ${activeSuspect.name}：${activeSuspect.look}`
              : '点上面的照片，看看它有什么特点。'}
          </p>
        </div>

        <div className="case-board-path" role="group" aria-label="破案三步">
          <div className="case-board-step">
            <span className="case-board-step-icon" aria-hidden="true">
              👂
            </span>
            <strong>听声音</strong>
            <span>{questionCount} 题</span>
          </div>
          <div className="case-board-step">
            <span className="case-board-step-icon" aria-hidden="true">
              🔍
            </span>
            <strong>集线索</strong>
            <span>{story.clues.length} 张</span>
          </div>
          <div className="case-board-step">
            <span className="case-board-step-icon" aria-hidden="true">
              🎯
            </span>
            <strong>抓真凶</strong>
            <span>1 个</span>
          </div>
        </div>

        <button type="button" className="case-board-cta" onClick={onStart} disabled={solved}>
          {solved ? '✅ 今日已破案 · 明天换新案' : (ctaLabel ?? '🔍 出发破案！')}
        </button>
        <p className="case-board-cta-note">首答答对就能收集线索卡，集齐线索指认真凶。</p>
      </div>
    </div>
  )
}