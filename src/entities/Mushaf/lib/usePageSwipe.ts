import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'
import { project } from 'features/QuranPlayer/lib/useSheetDrag'

/** The finger has to move this far before it is a swipe and not a tap. */
const SLOP = 8
const HOLD = 350
const WORD = '[data-word]'
const TURN_AT = 0.35
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

interface Options {
  page: number
  lastPage: number
  enabled: boolean
  onStart: () => void
  onTurn: (page: number) => void
  /** A tap anywhere on the page. A word is heard when it is held: on a phone the words leave no free place. */
  onTap: () => void
}

const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01

/** Turns the pages with a finger. The mushaf is read from right to left, so the next page comes from the left. */
export const usePageSwipe = ({ page, lastPage, enabled, onStart, onTurn, onTap }: Options) => {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; active: boolean; points: { x: number; time: number }[] } | null>(null)
  const settling = useRef(false)
  const swiped = useRef(false)
  const hold = useRef<{ timer: number; word: HTMLElement; done: boolean } | null>(null)

  const release = useCallback(() => {
    const held = hold.current
    hold.current = null
    if (!held) return null
    window.clearTimeout(held.timer)
    delete held.word.dataset.held
    return held.done ? held.word : null
  }, [])
  useEffect(() => () => { release() }, [release])

  const reset = useCallback(() => {
    const element = track.current
    if (!element) return
    delete element.dataset.moving
    ;[...element.children].forEach(item => {
      const { style } = item as HTMLElement
      style.transform = ''
      style.opacity = ''
    })
  }, [])

  // The new page is in the middle now, where the finger has just brought it.
  useLayoutEffect(() => {
    settling.current = false
    reset()
  }, [page, reset])

  // A page that is zoomed in is moved by the browser.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport || !enabled) return
    const update = () => { if (track.current) track.current.style.touchAction = zoomed() ? 'auto' : '' }
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [enabled])

  /** Where the pages are when the finger has moved by `offset`. */
  const placesAt = (offset: number): [HTMLElement, Keyframe][] => {
    const element = track.current
    if (!element) return []
    // The page being read is on top of the pile, and the one under it comes up from the depth.
    const width = element.offsetWidth
    const way = Math.min(1, Math.abs(offset) / width)
    return [...element.children].map(child => {
      const sheet = child as HTMLElement
      const side = sheet.dataset.side
      if (!side) return [sheet, { transform: `translateX(${offset}px)` }]
      const comes = (side === 'next') === offset > 0
      const from = (side === 'next' ? -1 : 1) * width * 0.28
      return [sheet, { transform: `translateX(${from * (1 - way)}px)`, opacity: comes ? 0.45 + 0.55 * way : 0 }]
    })
  }

  const place = (offset: number) => {
    placesAt(offset).forEach(([element, { transform, opacity }]) => {
      element.style.transform = String(transform)
      element.style.opacity = String(opacity ?? '')
    })
  }

  const settle = (from: number, to: number, done?: () => void) => {
    if (!track.current) return
    settling.current = true
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // At the very end the sign is lost, and with it the page that has to go back under.
    const end = placesAt(to || Math.sign(from) * 0.01)
    const animations = placesAt(from).map(([element, start], index) =>
      element.animate([start, end[index][1]], { duration: still ? 0 : 300, easing: EASE }))
    place(to)
    animations[0].onfinish = () => {
      if (done) done()
      else {
        reset()
        settling.current = false
      }
    }
  }

  const finish = (event: PointerEvent, cancelled: boolean) => {
    const current = drag.current
    if (!current || event.pointerId !== current.id) return
    drag.current = null
    if (!current.active || !track.current) return
    const width = track.current.offsetWidth
    const offset = shift(event.clientX - current.x)
    const first = current.points[0]
    const elapsed = event.timeStamp - first.time
    const velocity = elapsed > 0 ? (event.clientX - first.x) / elapsed * 1000 : 0
    const end = offset + project(velocity)
    const next = offset > 0 ? page + 1 : page - 1
    // A flick back cancels the turn, however far the page has come.
    const turns = !cancelled && Math.sign(end) === Math.sign(offset) && Math.abs(end) > width * TURN_AT
    if (turns && next >= 1 && next <= lastPage) settle(offset, Math.sign(offset) * width, () => onTurn(next))
    else settle(offset, 0)
  }

  // There is nothing after the last page and before the first: they give way only a little.
  const shift = (offset: number) => {
    const blocked = offset > 0 ? page >= lastPage : page <= 1
    return blocked ? offset * 60 / (60 + Math.abs(offset)) : offset
  }

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      swiped.current = false
      release()
      // The second finger means a zoom.
      if (drag.current) {
        // It is not a tap either.
        swiped.current = true
        if (drag.current.active) settle(shift(drag.current.points[drag.current.points.length - 1].x - drag.current.x), 0)
        drag.current = null
        return
      }
      if (settling.current) return
      const word = (event.target as HTMLElement).closest<HTMLElement>(WORD)
      if (word && event.button === 0) {
        const press = {
          word, done: false,
          timer: window.setTimeout(() => {
            press.done = true
            word.dataset.held = ''
          }, HOLD),
        }
        hold.current = press
      }
      if (event.pointerType === 'mouse' || zoomed()) return
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false, points: [{ x: event.clientX, time: event.timeStamp }] }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current
      if (!current || event.pointerId !== current.id || !track.current) return
      if (!current.active) {
        const x = Math.abs(event.clientX - current.x)
        const y = Math.abs(event.clientY - current.y)
        if (Math.max(x, y) < SLOP) return
        release()
        if (y > x) { drag.current = null; return }
        current.active = true
        // Starts from here, so that the page does not jump under the finger.
        current.x = event.clientX
        swiped.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        track.current.dataset.moving = ''
        onStart()
      }
      current.points.push({ x: event.clientX, time: event.timeStamp })
      while (current.points.length > 2 && event.timeStamp - current.points[0].time > 80) current.points.shift()
      place(shift(event.clientX - current.x))
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      // Browsers let the sound start when the finger leaves the screen, not while it is held.
      const word = release()
      if (word) {
        swiped.current = true
        word.click()
      }
      finish(event, false)
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      release()
      finish(event, true)
    },
    onClickCapture: (event: MouseEvent) => {
      // From the keyboard, or from the word that was held.
      if (event.detail === 0) return
      const target = (event.target as HTMLElement).closest('button')
      if (target && !target.matches(WORD) && !swiped.current) return
      event.preventDefault()
      event.stopPropagation()
      if (!swiped.current) onTap()
      swiped.current = false
    },
    // The phone would open its own menu for a long press.
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  }

  return { track, handlers: enabled ? handlers : undefined }
}
