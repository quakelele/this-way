import { useStoredState } from 'shared/hooks/useStoredState'

export const useNameBookmarks = () => {
  const [stored, setStored] = useStoredState<number[]>('allah-name-bookmarks', [])
  const bookmarks = Array.isArray(stored) ? stored : []
  const toggleBookmark = (number: number) =>
    setStored(bookmarks.includes(number) ? bookmarks.filter(item => item !== number) : [...bookmarks, number])

  return { bookmarks, toggleBookmark }
}
