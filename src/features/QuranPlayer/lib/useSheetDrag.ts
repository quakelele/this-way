import { useRef } from 'react'
import type { PointerEvent } from 'react'

const SHEET = '.ant-drawer-content'
const CLOSE_AT = 0.4

/** Where a flick would come to rest: the exponential decay used by native scrolling. */
export const project = (velocity: number, rate = 0.99) => (velocity / 1000) * rate / (1 - rate)

/** Lets the user drag a bottom sheet down by its header and drop or flick it to close. */
export const useSheetDrag = (onClose: () => void) => {
  const drag = useRef<{ sheet: HTMLElement; start: number; points: { y: number; time: number }[] } | null>(null)

  const finish = (event: PointerEvent, cancelled: boolean) => {
    if (!drag.current) return
    const { sheet, start, points } = drag.current
    drag.current = null
    const first = points[0]
    const elapsed = event.timeStamp - first.time
    const velocity = elapsed > 0 ? (event.clientY - first.y) / elapsed * 1000 : 0
    const offset = event.clientY - start
    if (!cancelled && offset > 10 && offset + project(velocity) > sheet.offsetHeight * CLOSE_AT) {
      // The drawer slides away from where the finger left it.
      onClose()
      return
    }
    sheet.style.transition = 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
    sheet.style.transform = ''
  }

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const sheet = event.currentTarget.closest<HTMLElement>(SHEET)
      if (!sheet || event.button !== 0 || (event.target as HTMLElement).closest('button, input')) return
      event.currentTarget.setPointerCapture(event.pointerId)
      // Start from what is on screen, so a sheet caught on its way back does not jump.
      const shown = new DOMMatrix(getComputedStyle(sheet).transform).m42
      sheet.style.transition = 'none'
      sheet.style.transform = `translateY(${shown}px)`
      drag.current = { sheet, start: event.clientY - shown, points: [{ y: event.clientY, time: event.timeStamp }] }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current) return
      const { sheet, start, points } = drag.current
      points.push({ y: event.clientY, time: event.timeStamp })
      while (points.length > 2 && event.timeStamp - points[0].time > 80) points.shift()
      const offset = event.clientY - start
      // Up is the end of the way: the sheet follows less and less.
      const shift = offset > 0 ? offset : offset * 60 / (60 + Math.abs(offset))
      sheet.style.transform = `translateY(${shift}px)`
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => finish(event, false),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => finish(event, true),
  }
}
