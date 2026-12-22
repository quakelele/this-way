import { useState, useEffect } from 'react'

/** Near the top of the page the bars are always shown: there is no text to uncover yet. */
const TOP = 120
/** A finger resting on the screen moves the page a little, that is not a change of direction. */
const TURN = 10

let heldUntil = 0

/** Call before scrolling from code: only the reader's own scrolling shows and hides the bars. */
export const holdBars = () => { heldUntil = performance.now() + 150 }

/** False while the page is scrolled down, true again as soon as it is scrolled up. */
export const useVisibleInScroll = () => {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    let last = window.scrollY
    let turn = last
    let down = false

    const handleScroll = () => {
      // Safari scrolls past both ends of the page and springs back.
      const end = document.documentElement.scrollHeight - window.innerHeight
      const y = Math.max(0, Math.min(window.scrollY, end))
      if (y < TOP) {
        setIsVisible(true)
        turn = y
      } else if (performance.now() < heldUntil || Math.abs(y - last) > window.innerHeight) {
        turn = y
      } else if (y !== last) {
        if (y > last !== down) {
          down = y > last
          turn = last
        }
        if (Math.abs(y - turn) > TURN) setIsVisible(!down)
      }
      last = y
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return isVisible
}
