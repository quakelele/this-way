import { useStoredState } from 'shared/hooks/useStoredState'

export const useNameBookmarks = () => {
  const [stored, setStored] = useStoredState<number[]>('allah-name-bookmarks', [])
  const bookmarks = Array.isArray(stored) ? stored : []
  const toggleBookmark = (number: number) =>
    setStored(bookmarks.includes(number) ? bookmarks.filter(item => item !== number) : [...bookmarks, number])

  // The latest list, because this is called some time after a removal.
  const restoreBookmark = (number: number) => setStored(latest => latest.includes(number) ? latest : [...latest, number])

  return { bookmarks, toggleBookmark, restoreBookmark }
}
