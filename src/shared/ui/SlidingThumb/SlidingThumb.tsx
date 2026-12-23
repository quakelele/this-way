import { useLayoutEffect, useRef } from 'react'
import styles from './SlidingThumb.module.scss'

interface Place { left: number; top: number; width: number; height: number }

const SELECTED = '[aria-current="page"], [aria-pressed="true"]'

/** Where each thumb was when its row was taken off the page. */
const lastPlaces = new Map<string, { place: Place; at: number }>()

const put = (thumb: HTMLElement, { left, top, width, height }: Place) => {
  thumb.style.transform = `translate(${left}px, ${top}px)`
  thumb.style.width = `${width}px`
  thumb.style.height = `${height}px`
}

/**
 * The raised button under the selected item of a row. It slides to the item that becomes selected.
 * The row must be `position: relative` and `isolation: isolate`.
 */
export const SlidingThumb = ({ name, className = '' }: { name: string; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null)
  const place = useRef<Place | null>(null)

  const move = () => {
    const thumb = ref.current
    const item = thumb?.parentElement?.querySelector<HTMLElement>(SELECTED)
    if (!thumb) return
    thumb.hidden = !item
    if (!item) {
      place.current = null
      return
    }
    const next = { left: item.offsetLeft, top: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight }
    const from = place.current
    if (from && from.left === next.left && from.top === next.top && from.width === next.width && from.height === next.height) return
    // The first time it is just there, without a slide.
    thumb.style.transition = from ? '' : 'none'
    put(thumb, next)
    if (!from) void thumb.offsetWidth
    place.current = next
  }

  useLayoutEffect(() => {
    const thumb = ref.current
    const row = thumb?.parentElement
    if (!thumb || !row) return
    // The row may be built anew by the very tap that selects another item: the slide begins where it was.
    const before = lastPlaces.get(name)
    if (before && performance.now() - before.at < 500) {
      thumb.style.transition = 'none'
      put(thumb, before.place)
      void thumb.offsetWidth
      place.current = before.place
    }
    const observer = new ResizeObserver(move)
    observer.observe(row)
    return () => {
      observer.disconnect()
      if (place.current) lastPlaces.set(name, { place: place.current, at: performance.now() })
    }
  }, [name])

  // After every render of the row: any of them may select another item.
  useLayoutEffect(move)

  return <span ref={ref} className={`${styles.thumb} ${className}`} aria-hidden="true" />
}
