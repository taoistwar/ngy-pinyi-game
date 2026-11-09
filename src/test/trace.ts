import { fireEvent } from '@testing-library/react'
import type { ContourTone } from '../game/trace'

/**
 * jsdom 没有实现 PointerEvent，`fireEvent.pointer*` 会退化成不带坐标的事件，
 * 那样调型画板采样拿不到 clientX/clientY，判定永远失败。测试前调用一次。
 */
export function installPointerEvent() {
  if (typeof window === 'undefined' || window.PointerEvent) return

  class PointerEventPolyfill extends window.MouseEvent {
    pointerId: number

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init)
      this.pointerId = init.pointerId ?? 1
    }
  }

  // @ts-expect-error 测试环境补丁
  window.PointerEvent = PointerEventPolyfill
}

/** 屏幕坐标里 y 向下，所以"音高上升"对应 dy 变负。 */
const STROKES: Record<ContourTone, Array<[number, number]>> = {
  1: [
    [0, 0],
    [40, 0],
    [80, 0],
    [120, 0]
  ],
  2: [
    [0, 0],
    [40, -25],
    [80, -50],
    [120, -75]
  ],
  3: [
    [0, 0],
    [40, 30],
    [80, 35],
    [120, -30]
  ],
  4: [
    [0, 0],
    [40, 25],
    [80, 50],
    [120, 75]
  ]
}

/** 在调型画板上按某一声的形状划一笔。 */
export function drawToneStroke(
  board: HTMLElement,
  tone: ContourTone,
  origin = { x: 120, y: 260 }
) {
  const stroke = STROKES[tone]

  fireEvent.pointerDown(board, { clientX: origin.x, clientY: origin.y, pointerId: 1 })
  for (const [dx, dy] of stroke) {
    fireEvent.pointerMove(board, {
      clientX: origin.x + dx,
      clientY: origin.y + dy,
      pointerId: 1
    })
  }

  const [lastDx, lastDy] = stroke[stroke.length - 1]
  fireEvent.pointerUp(board, {
    clientX: origin.x + lastDx,
    clientY: origin.y + lastDy,
    pointerId: 1
  })
}

/** 从容器里找到调型画板并按某一声划一笔。 */
export function drawTone(container: HTMLElement, tone: ContourTone) {
  const board = container.querySelector<HTMLElement>('.tone-trace')
  if (!board) throw new Error('missing .tone-trace board')
  drawToneStroke(board, tone)
}
