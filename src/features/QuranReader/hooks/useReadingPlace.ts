import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { isSamePosition, movePlace, offerPlace, placeToGoOn } from '../lib/readingPosition'
import type { ReadingPosition } from '../lib/readingPosition'

const INPUTS = ['wheel', 'touchmove', 'pointerdown', 'keydown']

interface Visit {
  /** Where the reading was when the reader first touched the page. */
  opened?: ReadingPosition
  touched: boolean
  last?: ReadingPosition
  /** The saved place that moves with this reading. It is null when the reader only looks into another place. */
  place?: ReadingPosition | null
}

/**
 * Keeps the place in the reading. It moves only when the reader goes on from it. For any other
 * surah or a far ayah nothing is saved: the reader is asked about it in the list of the surahs.
 */
export const useReadingPlace = () => {
  const { key } = useLocation()
  const returned = useNavigationType() === 'POP'
  const visitKey = returned ? key : ''
  const visit = useRef<Visit>({ touched: false })

  useEffect(() => {
    visit.current = { touched: false, opened: visit.current.last, last: visit.current.last }
    const onInput = () => { visit.current.touched = true }
    INPUTS.forEach(name => window.addEventListener(name, onInput, { passive: true, capture: true }))
    return () => INPUTS.forEach(name => window.removeEventListener(name, onInput, { capture: true }))
  }, [visitKey])

  return useCallback((here: ReadingPosition) => {
    let current = visit.current
    const { last } = current
    if (last && isSamePosition(last, here)) return
    // The mushaf is not built anew for a jump to a far page.
    if (last?.page && here.page && Math.abs(last.page - here.page) > 1) current = visit.current = { touched: false }
    current.last = here
    // Until the page is touched it is the site that scrolls it.
    if (!current.touched || !current.opened) {
      current.opened = here
      return
    }
    if (current.place === undefined) current.place = placeToGoOn(current.opened)
    if (current.place) {
      movePlace(current.place, here)
      current.place = here
    } else {
      offerPlace(here)
    }
  }, [])
}
