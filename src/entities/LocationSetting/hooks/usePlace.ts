import { createContext, useContext } from 'react'
import type { useLocationWithSearch } from './useLocationWithSearch'

export const PlaceContext = createContext<ReturnType<typeof useLocationWithSearch> | null>(null)

/** The place for the prayers. It is found once for the whole site, see PlaceProvider. */
export const usePlace = () => {
  const place = useContext(PlaceContext)
  if (!place) throw new Error('usePlace is used outside of PlaceProvider')
  return place
}
