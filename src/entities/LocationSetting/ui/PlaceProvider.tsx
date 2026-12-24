import type { ReactNode } from 'react'
import { useLocationWithSearch } from '../hooks/useLocationWithSearch'
import { PlaceContext } from '../hooks/usePlace'

/** Finds the place as soon as the site is open, on any page, so the prayers are ready before their tab is. */
export const PlaceProvider = ({ children }: { children: ReactNode }) => (
  <PlaceContext.Provider value={useLocationWithSearch()}>{children}</PlaceContext.Provider>
)
