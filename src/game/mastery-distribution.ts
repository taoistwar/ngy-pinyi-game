// 答题速度分布统计（家长报告数据源）。
// 纯叶子：只依赖 progress 类型；对 attempts 数组做只读聚合，不写状态。

import type { Attempt } from './progress'

export type SpeedDistribution = {
  /** 第 1 次就答对（attemptsUsed === 1） */
  first: number
  /** 第 2 次答对（attemptsUsed === 2） */
  second: number
  /** 第 3 次答对（attemptsUsed === 3） */
  third: number
  /** 三次全错被揭示（attemptsUsed === 4） */
  revealed: number
  /** 旧数据无 attemptsUsed 字段（unknown） */
  unknown: number
  total: number
}

export function speedDistribution(attempts: Attempt[], window = 500): SpeedDistribution {
  const dist: SpeedDistribution = { first: 0, second: 0, third: 0, revealed: 0, unknown: 0, total: 0 }
  if (attempts.length === 0) return dist

  // 取最近 window 条（按 ts 降序）
  const recent = [...attempts].sort((a, b) => b.ts - a.ts).slice(0, Math.max(0, window))

  for (const attempt of recent) {
    switch (attempt.attemptsUsed) {
      case 1:
        dist.first += 1
        break
      case 2:
        dist.second += 1
        break
      case 3:
        dist.third += 1
        break
      case 4:
        dist.revealed += 1
        break
      default:
        dist.unknown += 1
        break
    }
    dist.total += 1
  }

  return dist
}
