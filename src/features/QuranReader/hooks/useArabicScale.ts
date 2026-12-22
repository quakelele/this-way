import type { CSSProperties } from 'react'
import { useStoredState } from 'shared/hooks/useStoredState'

export const ARABIC_SCALE = { min: 80, max: 160, step: 10 }

/** Size of the Arabic text in percent. */
export const useArabicScale = () => {
  const [stored, setScale] = useStoredState('quran-arabic-scale', 100)
  const scale = Number.isFinite(stored) ? Math.min(ARABIC_SCALE.max, Math.max(ARABIC_SCALE.min, stored)) : 100
  return { scale, setScale, style: { '--arabic-scale': scale / 100 } as CSSProperties }
}
