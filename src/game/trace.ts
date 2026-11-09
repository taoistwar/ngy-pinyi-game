/**
 * 听音画调型：把孩子手指划过的轨迹，判成最接近的声调。
 *
 * 只用相对几何（手指位移），不依赖容器尺寸，
 * 所以缩放、滚动、不同机型都不会影响判定。
 */

export type TraceSample = { x: number; y: number }
export type TracePoint = { x: number; y: number }

/** 画板上只认四声，轻声没有调型曲线。 */
export type ContourTone = 1 | 2 | 3 | 4

/** 重采样点数，够平滑又不至于把抖动当形状。 */
export const TRACE_POINTS = 21

export const CONTOUR_TONES: ContourTone[] = [1, 2, 3, 4]

/** 少于 4 个采样点视为误触，不成一条线。 */
const MIN_SAMPLES = 4

/** 水平跨度不足（像素）视为没画开，通常是点了一下。 */
const MIN_SPAN_X = 40

/** 竖直起伏小于该值（像素）视为水平线，对应一声；渲染层也用这个阈值。 */
export const FLAT_SPAN = 6

const RAW_SHAPES: Record<ContourTone, (t: number) => number> = {
  1: () => 0.85,
  2: (t) => 0.15 + 0.75 * t,
  3: (t) => (t <= 0.55 ? 0.6 - (0.5 * t) / 0.55 : 0.1 + (0.65 * (t - 0.55)) / 0.45),
  4: (t) => 0.95 - 0.8 * t
}

function stretch(values: number[]): number[] {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min
  if (span < 1e-6) return values.map(() => 0.5)
  return values.map((value) => (value - min) / span)
}

const SHAPE_CACHE = new Map<ContourTone, TracePoint[]>()

/** 四声的标准调型，音高拉伸到 0–1，供比对与参考曲线使用。 */
export function shapeOf(tone: ContourTone): TracePoint[] {
  const cached = SHAPE_CACHE.get(tone)
  if (cached) return cached

  const raw = Array.from({ length: TRACE_POINTS }, (_, index) =>
    RAW_SHAPES[tone](index / (TRACE_POINTS - 1))
  )
  const stretched = stretch(raw)
  const shape = stretched.map((pitch, index) => ({
    x: index / (TRACE_POINTS - 1),
    y: pitch
  }))
  SHAPE_CACHE.set(tone, shape)
  return shape
}

function fillGaps(values: Array<number | null>): number[] {
  const filled = values.slice()
  let last: number | null = null
  for (let index = 0; index < filled.length; index += 1) {
    const value = filled[index]
    if (value !== null) {
      last = value
      continue
    }
    const next = filled.slice(index).find((item) => item !== null) ?? last ?? 0.5
    filled[index] = last === null ? next : (last + next) / 2
  }
  return filled.map((value) => (value === null ? 0.5 : value))
}

/** 把手指轨迹重采样成 21 个音高点；不成形时返回 null。 */
export function normalizeTrace(samples: TraceSample[]): TracePoint[] | null {
  if (samples.length < MIN_SAMPLES) return null

  const xs = samples.map((sample) => sample.x)
  const ys = samples.map((sample) => sample.y)
  const minX = Math.min(...xs)
  const spanX = Math.max(...xs) - minX
  if (spanX < MIN_SPAN_X) return null

  const minY = Math.min(...ys)
  const spanY = Math.max(...ys) - minY
  const flat = spanY < FLAT_SPAN

  const sums = new Array<number>(TRACE_POINTS).fill(0)
  const counts = new Array<number>(TRACE_POINTS).fill(0)

  for (const sample of samples) {
    const slot = Math.round(((sample.x - minX) / spanX) * (TRACE_POINTS - 1))
    // 屏幕 y 向下增大，音高要反过来
    const pitch = flat ? 0.5 : 1 - (sample.y - minY) / spanY
    sums[slot] += pitch
    counts[slot] += 1
  }

  const buckets: Array<number | null> = sums.map((sum, index) =>
    counts[index] > 0 ? sum / counts[index] : null
  )

  return fillGaps(buckets).map((pitch, index) => ({
    x: index / (TRACE_POINTS - 1),
    y: pitch
  }))
}

export type ToneMatch = { tone: ContourTone; distance: number }

/** 三点加权平滑，抹掉手抖，保留走向。 */
function smooth(values: number[]): number[] {
  return values.map((value, index) => {
    const prev = values[index - 1] ?? value
    const next = values[index + 1] ?? value
    return (prev + value * 2 + next) / 4
  })
}

function slopes(values: number[]): number[] {
  return values.slice(1).map((value, index) => value - values[index])
}

/** 只看"在升、在降、还是平"，对幅度不敏感，孩子画得轻也认。 */
function direction(slope: number): number {
  if (Math.abs(slope) < 0.03) return 0
  return slope > 0 ? 1 : -1
}

function levelDistance(a: number[], b: number[]): number {
  let total = 0
  for (let index = 0; index < a.length; index += 1) total += Math.abs(a[index] - b[index])
  return total / a.length
}

function directionDistance(a: number[], b: number[]): number {
  const left = slopes(a).map(direction)
  const right = slopes(b).map(direction)
  let total = 0
  for (let index = 0; index < left.length; index += 1) {
    total += Math.abs(left[index] - right[index]) / 2
  }
  return total / left.length
}

/**
 * 判定画出来的轨迹最接近哪一声；无法判定时返回 null。
 *
 * 音高高度占 4 成、升降走向占 6 成：
 * 孩子画得高低不一但方向对，仍然算对；而"先降后升"和"一路降"必须区分开。
 */
export function matchTone(samples: TraceSample[]): ToneMatch | null {
  const trace = normalizeTrace(samples)
  if (!trace) return null

  const traceY = smooth(trace.map((point) => point.y))

  let best: ToneMatch | null = null
  for (const tone of CONTOUR_TONES) {
    const shapeY = smooth(shapeOf(tone).map((point) => point.y))
    const distance =
      levelDistance(traceY, shapeY) * 0.4 + directionDistance(traceY, shapeY) * 0.6
    if (!best || distance < best.distance) best = { tone, distance }
  }

  return best
}
