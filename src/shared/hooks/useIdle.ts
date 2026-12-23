import { useEffect, useState } from 'react'

const BUSY = '[aria-expanded="true"], [data-idle-area] :focus-visible, input[placeholder]:focus:not(:placeholder-shown)'
const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const

/**
 * True after `delay` ms without a touch of the mouse, the screen or the keyboard.
 * The tap of a finger that ends it does nothing else: the finger does not see what is under it.
 */
export const useIdle = (enabled: boolean, delay: number) => {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let timer = 0
    let asleep = false
    let woken = false
    let place = ''
    const wait = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        // An open list, a search or a control reached with the keyboard must not go from under the user.
        if (document.querySelector(BUSY)) wait()
        else {
          asleep = true
          setIdle(true)
        }
      }, delay)
    }
    const wake = (event: Event) => {
      // Browsers also send a move when the page changes under a mouse that stands still.
      if (event.type === 'pointermove') {
        const { screenX, screenY } = event as PointerEvent
        const now = `${screenX}:${screenY}`
        if (now === place) return
        place = now
      }
      if (event.type === 'pointerdown') {
        woken = asleep && (event as PointerEvent).pointerType !== 'mouse'
        if (woken) event.stopPropagation()
      }
      asleep = false
      setIdle(false)
      wait()
    }
    const onClick = (event: Event) => {
      if (!woken) return
      woken = false
      event.preventDefault()
      event.stopPropagation()
    }
    wait()
    window.addEventListener('click', onClick, { capture: true })
    EVENTS.forEach(name => window.addEventListener(name, wake, { passive: true, capture: true }))
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('click', onClick, { capture: true })
      EVENTS.forEach(name => window.removeEventListener(name, wake, { capture: true }))
      setIdle(false)
    }
  }, [enabled, delay])

  return idle
}
