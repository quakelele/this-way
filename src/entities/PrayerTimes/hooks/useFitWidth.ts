import { useLayoutEffect, useRef } from 'react'

/** Sizes smaller than this are hard to read, so a long date goes out from under the clock. */
const [MIN, MAX] = [12, 17]

/** Makes the line under the clock exactly as wide as the clock. */
export const useFitWidth = (text: unknown) => {
  const above = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLParagraphElement>(null)

  useLayoutEffect(() => {
    const [clock, date] = [above.current, line.current]
    if (!clock || !date) return
    const fit = () => {
      const size = parseFloat(getComputedStyle(date).fontSize) * clock.offsetWidth / date.getBoundingClientRect().width
      if (Number.isFinite(size)) date.style.fontSize = `${Math.min(MAX, Math.max(MIN, size)).toFixed(2)}px`
    }
    fit()
    // The clock changes its size with the font and the screen.
    const watch = new ResizeObserver(fit)
    watch.observe(clock)
    return () => watch.disconnect()
  }, [text])

  return [above, line] as const
}
