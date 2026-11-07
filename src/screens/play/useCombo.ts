import { useState } from 'react'

export function useCombo(onMilestone: (combo: number) => void) {
  const [combo, setCombo] = useState(0)

  function hit() {
    const next = combo + 1
    setCombo(next)
    if (next % 3 === 0) onMilestone(next)
    return next
  }

  function miss() {
    setCombo(0)
  }

  return { combo, hit, miss }
}
