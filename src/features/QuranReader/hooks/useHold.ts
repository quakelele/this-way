import { useEffect, useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

export interface HoldPoint { x: number; y: number; isTouch: boolean }

/** As long as phones wait before their own menu. */
const HOLD = 450
/** A finger is never quite still. */
const SLIP = 10

/** Holding the finger or the mouse in one place, or the right button. The click that ends the holding does nothing. */
export const useHold = (onHold?: (point: HoldPoint) => void) => {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<HoldPoint | null>(null)
  const held = useRef(false)

  const cancel = () => window.clearTimeout(timer.current)
  useEffect(() => cancel, [])
  if (!onHold) return {}

  const hold = (point: HoldPoint) => {
    cancel()
    held.current = true
    // The finger is lifted over the open menu: that would be a tap beside it, and the menu would close.
    if (point.isTouch) window.addEventListener('touchend', event => event.preventDefault(), { once: true, capture: true, passive: false })
    onHold(point)
  }

  return {
    onPointerDown: (event: PointerEvent) => {
      cancel()
      held.current = false
      const point = { x: event.clientX, y: event.clientY, isTouch: event.pointerType !== 'mouse' }
      start.current = point
      if (event.button === 0 && event.isPrimary) timer.current = window.setTimeout(() => hold(point), HOLD)
    },
    onPointerMove: (event: PointerEvent) => {
      const from = start.current
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > SLIP) cancel()
    },
    onPointerUp: cancel,
    // The page has begun to scroll.
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (event: MouseEvent) => {
      // The selected words are copied with the menu of the browser.
      if (window.getSelection()?.isCollapsed === false) return
      event.preventDefault()
      if (!held.current) hold({ x: event.clientX, y: event.clientY, isTouch: (event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch' })
    },
    onClickCapture: (event: MouseEvent) => {
      if (!held.current) return
      held.current = false
      event.stopPropagation()
      event.preventDefault()
    },
  }
}
