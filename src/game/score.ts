export const POINTS_FIRST_TRY = 10
export const POINTS_AFTER_HELP = 5

export type ScoreInput = {
  firstTry: boolean
  solved: boolean
}

export function pointsFor({ firstTry, solved }: ScoreInput): number {
  if (!solved) return 0
  return firstTry ? POINTS_FIRST_TRY : POINTS_AFTER_HELP
}

export function sumPoints(points: number[]): number {
  return points.reduce((total, value) => total + value, 0)
}
