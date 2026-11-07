export function celebrationFor(combo: number): string | null {
  if (combo < 5 || combo % 5 !== 0) return null
  if (combo === 5) return '连对 5 题！'
  if (combo === 10) return '连对 10 题！神探之耳！'
  return `连对 ${combo} 题！无人能挡！`
}
