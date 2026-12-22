import { useMemo, useSyncExternalStore } from 'react'

const KEY = 'tafsir-bookmarks'
const listeners = new Set<() => void>()

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

const parse = (stored: string): string[] => {
  try {
    const value: unknown = JSON.parse(stored)
    return Array.isArray(value) ? value.filter(item => /^\d+:\d+$/.test(item)) : []
  } catch {
    return []
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

const toggleBookmark = (verseKey: string) => {
  const bookmarks = parse(read())
  try {
    localStorage.setItem(KEY, JSON.stringify(bookmarks.includes(verseKey)
      ? bookmarks.filter(key => key !== verseKey) : [...bookmarks, verseKey]))
  } catch (error) {
    console.error('Error saving to localStorage:', error)
  }
  listeners.forEach(listener => listener())
}

/** Explanations saved by the ayah. Shared, because the sheet and the list of bookmarks are on screen together. */
export const useTafsirBookmarks = () => {
  const stored = useSyncExternalStore(subscribe, read)
  return { bookmarks: useMemo(() => parse(stored), [stored]), toggleBookmark }
}
