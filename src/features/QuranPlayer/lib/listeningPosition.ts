import { reciters } from 'features/QuranReader/constants/reciters'
import { ayahCount } from 'features/QuranReader/lib/ayahNumber'

export interface ListeningPosition {
  verseKey: string
  reciter: string
  /** Seconds from the start of the ayah. */
  time: number
  /** The surahs that wait in the queue. */
  next: number[]
  /** The reader closed the player: the place is kept, but the player does not come back by itself. */
  closed?: boolean
}

const STORAGE_KEY = 'quran-listening-position'

const PLAYING_KEY = 'quran-was-playing'

/** Kept for the tab only: a reload goes on with the sound, a new visit opens in silence. */
export const saveWasPlaying = (playing: boolean) => {
  try {
    sessionStorage.setItem(PLAYING_KEY, String(playing))
  } catch {
    // The player then waits on a pause after a reload.
  }
}

export const readWasPlaying = () => {
  try {
    return sessionStorage.getItem(PLAYING_KEY) === 'true'
  } catch {
    return false
  }
}

/** The ayah that was playing last, to go on from it later. */
export const saveListeningPosition = (position: ListeningPosition) => {
  try {
    const value = JSON.stringify(position)
    if (localStorage.getItem(STORAGE_KEY) !== value) localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Listening must go on when the storage is full or blocked.
  }
}

export const readListeningPosition = (): ListeningPosition | null => {
  try {
    const { verseKey, reciter, time, next, closed } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    const [chapter, verse] = /^\d{1,3}:\d{1,3}$/.test(verseKey) ? verseKey.split(':').map(Number) : []
    if (!verse || !(verse <= ayahCount(chapter)) || !reciters.some(item => item.value === reciter)) return null
    return {
      verseKey, reciter, closed: closed === true,
      time: Number.isFinite(time) && time > 0 ? time : 0,
      next: Array.isArray(next) ? next.filter(id => Number.isInteger(id) && ayahCount(id)) : [],
    }
  } catch {
    return null
  }
}

export const closeListeningPosition = () => {
  const position = readListeningPosition()
  if (position) saveListeningPosition({ ...position, closed: true })
}
