import { useStoredState } from '../../../shared/hooks/useStoredState'

export const useFavorites = () => {
  const [favorites, setFavorites] = useStoredState<string[]>('quran-favorites', [])

  const toggleFavorite = (ayahId: string) => {
    setFavorites(prev => prev.includes(ayahId) ? prev.filter(id => id !== ayahId) : [...prev, ayahId])
  }

  /** Puts a removed bookmark back in its place. */
  const restoreFavorite = (ayahId: string, index: number) => {
    setFavorites(prev => prev.includes(ayahId) ? prev : [...prev.slice(0, index), ayahId, ...prev.slice(index)])
  }

  return { favorites, toggleFavorite, restoreFavorite }
}
