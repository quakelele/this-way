import { useMemo, useSyncExternalStore } from 'react'
import { ayahNumber } from './ayahNumber'

export interface ReadingPosition {
  verseKey: string
  /** Set when the user was reading the mushaf. */
  page?: number
}

export interface ReadingPlace extends ReadingPosition {
  /** When the user was last here. It is 0 for a place saved before the time was kept. */
  time: number
}

const PLACES_KEY = 'quran-reading-places'
/** The only place, as it was kept before there were several. */
const OLD_KEY = 'quran-reading-position'
/** Where the reader was away from the saved places, until they say whether to keep it. */
const OFFER_KEY = 'quran-reading-offer'
const CHANGED = 'reading-places-changed'

const readKey = (key: string) => {
  try {
    return localStorage.getItem(key) ?? ''
  } catch {
    return ''
  }
}
const readPlacesRaw = () => readKey(PLACES_KEY) || readKey(OLD_KEY)
const readOfferRaw = () => readKey(OFFER_KEY)

const write = (key: string, value: unknown) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
    window.dispatchEvent(new Event(CHANGED))
  } catch {
    // Reading must go on when the storage is full or blocked.
  }
}

const parsePlaces = (raw: string): ReadingPlace[] => {
  try {
    const value: unknown = JSON.parse(raw || '[]')
    return (Array.isArray(value) ? value : [value]).flatMap(item => {
      const { verseKey, page, time } = item ?? {}
      if (typeof verseKey !== 'string' || !/^\d{1,3}:\d{1,3}$/.test(verseKey)) return []
      return [{ verseKey, page: isMushafPage(page) ? page : undefined, time: Number(time) || 0 }]
    })
  } catch {
    return []
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** All the places in the reading, the latest one first. Only the reader removes them. */
export const useReadingPlaces = () => {
  const raw = useSyncExternalStore(subscribe, readPlacesRaw)
  return useMemo(() => parsePlaces(raw), [raw])
}

export const usePlaceOffer = (): ReadingPosition | undefined => {
  const raw = useSyncExternalStore(subscribe, readOfferRaw)
  return useMemo(() => parsePlaces(raw)[0], [raw])
}

export const isSamePosition = (a: ReadingPosition, b: ReadingPosition) => a.verseKey === b.verseKey && a.page === b.page

/** How far `b` is after `a`: in pages of the mushaf, or in ayahs. */
const pagesAfter = (a: ReadingPosition, b: ReadingPosition) => a.page && b.page ? b.page - a.page : undefined
const ayahsAfter = (a: ReadingPosition, b: ReadingPosition) => ayahNumber(b.verseKey) - ayahNumber(a.verseKey)

/** Two positions so close that one of them says nothing new. */
const isBeside = (a: ReadingPosition, b: ReadingPosition) => {
  const pages = pagesAfter(a, b)
  return pages === undefined ? Math.abs(ayahsAfter(a, b)) <= 5 : pages === 0
}

/** The saved place that is continued by a reading opened here, or null when it is another place. */
export const placeToGoOn = (opened: ReadingPosition): ReadingPosition | null => {
  const places = parsePlaces(readPlacesRaw())
  // Nothing can be lost yet, so there is nothing to ask about.
  if (!places.length) return opened
  return places.find(place => {
    const pages = pagesAfter(place, opened)
    if (pages !== undefined) return pages === 0 || pages === 1
    // An earlier ayah is another reading: following it would take the place back.
    const ayahs = ayahsAfter(place, opened)
    return ayahs >= -2 && ayahs <= 20
  }) ?? null
}

const putFirst = (place: ReadingPosition, others: ReadingPlace[]) => {
  const { verseKey, page } = place
  const rest = others.filter(other => !isBeside(other, place))
  write(PLACES_KEY, [{ verseKey, page, time: Date.now() }, ...rest])
}

/** The place goes on with the reading, and the others stay. */
export const movePlace = (from: ReadingPosition, to: ReadingPosition) => {
  putFirst(to, parsePlaces(readPlacesRaw()).filter(place => !isSamePosition(place, from)))
  // The reader is back at their own place and did not answer.
  if (readOfferRaw()) dismissOffer()
}

export const removePlace = (removed: ReadingPosition) =>
  write(PLACES_KEY, parsePlaces(readPlacesRaw()).filter(place => !isSamePosition(place, removed)))

export const restorePlace = (place: ReadingPlace, index: number) => {
  const places = parsePlaces(readPlacesRaw())
  places.splice(index, 0, place)
  write(PLACES_KEY, places)
}

export const offerPlace = (position: ReadingPosition) => write(OFFER_KEY, position)
export const dismissOffer = () => write(OFFER_KEY, null)
export const acceptOffer = (offer: ReadingPosition) => {
  putFirst(offer, parsePlaces(readPlacesRaw()))
  dismissOffer()
}

export const isMushafPage = (page: unknown): page is number =>
  Number.isInteger(page) && Number(page) >= 1 && Number(page) <= 604

export const ayahPath = (verseKey: string) => {
  const [chapter, verse] = verseKey.split(':')
  return verse === '1' ? `/${chapter}` : `/${chapter}#ayah-${verseKey}`
}

export const mushafPath = (chapterId: number | string, page?: number, verseKey?: string) =>
  `/${chapterId}?view=mushaf${page ? `&page=${page}` : ''}${verseKey ? `#ayah-${verseKey}` : ''}`

export const placePath = ({ verseKey, page }: ReadingPosition) =>
  page ? mushafPath(verseKey.split(':')[0], page, verseKey) : ayahPath(verseKey)
