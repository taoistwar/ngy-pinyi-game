import { useEffect, useState } from 'react'
import { rulesFor, type Difficulty } from '../../game/difficulty'

function useAnswerWindow(seconds: number | null, active: boolean) {
  const [started, setStarted] = useState(false)
  const [remaining, setRemaining] = useState<number | null>(seconds)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    if (!started || seconds === null || !active) return
    setRemaining(seconds)
    setExpired(false)
    const deadline = Date.now() + seconds * 1000
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) {
        setExpired(true)
        window.clearInterval(id)
      }
    }, 250)
    return () => window.clearInterval(id)
  }, [started, seconds, active])

  function start() {
    if (seconds !== null) setStarted(true)
  }

  function reset() {
    setStarted(false)
    setRemaining(seconds)
    setExpired(false)
  }

  return { started, remaining, expired, start, reset }
}

export function useListenSession(difficulty: Difficulty | undefined, answered: boolean) {
  const rules = rulesFor(difficulty)
  const timer = useAnswerWindow(rules.answerSeconds, !answered)
  const [plays, setPlays] = useState(0)
  const playsLeft = rules.maxPlays === null ? null : Math.max(0, rules.maxPlays - plays)
  const exhausted = playsLeft === 0
  // 答题后答案已经公布，允许反复听这段声音：不再计时，也不再扣重听次数。
  const canPlay = answered || !exhausted

  function play(playFn: (rate: number) => void, slow = false) {
    const rate = slow ? Math.max(0.5, rules.speechRate * 0.7) : rules.speechRate
    if (answered) {
      playFn(rate)
      return
    }
    if (exhausted) return
    playFn(rate)
    timer.start()
    setPlays((count) => count + 1)
  }

  function reset() {
    timer.reset()
    setPlays(0)
  }

  let hint: string
  if (timer.expired) hint = '时间到，这题不计首答正确，慢慢选完就好。'
  else if (exhausted) hint = '重听次数已用完，选一个最像的吧。'
  else if (rules.answerSeconds === null) hint = '轻松模式：不限时，可以反复听。'
  else if (!timer.started) hint = `${rules.answerSeconds} 秒作答 · 可重听 2 次`
  else hint = `还剩 ${timer.remaining} 秒 · 还可听 ${playsLeft} 次`

  return {
    rules,
    remaining: timer.remaining,
    expired: timer.expired,
    playsLeft,
    canPlay,
    hint,
    play,
    reset
  }
}
