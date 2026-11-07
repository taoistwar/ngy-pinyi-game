import { useState } from 'react'
import type { CaseStory } from '../game/case-stories'
import { playFanfare } from '../game/audio'
import { Celebration } from './Celebration'

type Props = {
  code: string
  title: string
  story: CaseStory
  cluesFound: number
}

export function CaseClosing({ code, title, story, cluesFound }: Props) {
  const [cleared, setCleared] = useState<number[]>([])
  const [caught, setCaught] = useState(false)
  const ending = cluesFound >= story.clues.length ? story.perfect : story.solved

  function pick(index: number) {
    if (caught) return
    if (index === story.culprit) {
      setCaught(true)
      playFanfare()
      return
    }
    setCleared((prev) => (prev.includes(index) ? prev : [...prev, index]))
  }

  return (
    <section className="case-closing">
      <div className="closing-head">
        <h2>结案 · {code}</h2>
        <span>{title}</span>
      </div>

      <div className="clue-row">
        {story.clues.map((clue, index) => {
          const found = index < cluesFound
          return (
            <div key={clue} className={`clue-card ${found ? 'is-found' : 'is-missing'}`}>
              <span className="clue-index">线索 {index + 1}</span>
              <strong>{found ? clue : '线索未找到'}</strong>
            </div>
          )
        })}
      </div>

      <h3 className="closing-sub">指认嫌疑人</h3>
      <div className="suspect-pick">
        {story.suspects.map((suspect, index) => {
          const isCleared = cleared.includes(index)
          return (
            <button
              key={suspect.name}
              className={`suspect-card ${caught && index === story.culprit ? 'is-caught' : ''} ${
                isCleared ? 'is-cleared' : ''
              }`}
              onClick={() => pick(index)}
              disabled={caught}
            >
              <strong>{suspect.name}</strong>
              <span>{isCleared ? '已排除' : suspect.look}</span>
            </button>
          )
        })}
      </div>

      {caught ? (
        <>
          <Celebration message="案件告破！" />
          <p className="closing-verdict">真凶：{story.suspects[story.culprit].name}</p>
          <p className="closing-story">{ending}</p>
        </>
      ) : (
        <p className="closing-hint">
          {cluesFound > 0
            ? '对照线索卡，想一想谁最有可能。'
            : '这次没有抓到线索，下次首答更准就能集齐线索卡。'}
        </p>
      )}
    </section>
  )
}
