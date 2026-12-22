export interface ReadingPosition {
  verseKey: string
  /** Set when the user was reading the mushaf. */
  page?: number
}

const STORAGE_KEY = 'quran-reading-position'

export const saveReadingPosition = (position: ReadingPosition) => {
  try {
    const value = JSON.stringify(position)
    if (localStorage.getItem(STORAGE_KEY) !== value) localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Reading must go on when the storage is full or blocked.
  }
}

export const readReadingPosition = (): ReadingPosition | null => {
  try {
    const { verseKey, page } = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof verseKey !== 'string' || !/^\d{1,3}:\d{1,3}$/.test(verseKey)) return null
    return { verseKey, page: isMushafPage(page) ? page : undefined }
  } catch {
    return null
  }
}

export const isMushafPage = (page: unknown): page is number =>
  Number.isInteger(page) && Number(page) >= 1 && Number(page) <= 604

export const ayahPath = (verseKey: string) => {
  const [chapter, verse] = verseKey.split(':')
  return verse === '1' ? `/${chapter}` : `/${chapter}#ayah-${verseKey}`
}

export const mushafPath = (chapterId: number | string, page?: number, verseKey?: string) =>
  `/${chapterId}?view=mushaf${page ? `&page=${page}` : ''}${verseKey ? `#ayah-${verseKey}` : ''}`
