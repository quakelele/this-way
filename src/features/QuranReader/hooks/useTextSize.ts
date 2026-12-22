import type { CSSProperties } from 'react'
import { useStoredState } from 'shared/hooks/useStoredState'

const DEFAULT = 100
export const ARABIC_SIZE = { min: 80, max: 200, step: 10 }
export const TRANSLATION_SIZE = { min: 80, max: 200, step: 10 }

const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT

/** Sizes of the Arabic text and of the translation in percent. The ayah card reads them from `style`. */
export const useTextSize = () => {
  const [storedArabic, setArabic] = useStoredState('quran-arabic-scale', DEFAULT)
  const [storedTranslation, setTranslation] = useStoredState('quran-translation-scale', DEFAULT)
  const arabic = clamp(storedArabic, ARABIC_SIZE)
  const translation = clamp(storedTranslation, TRANSLATION_SIZE)
  return {
    arabic, translation, setArabic, setTranslation,
    style: { '--arabic-scale': arabic / 100, '--translation-scale': translation / 100 } as CSSProperties,
  }
}

export type TextSize = ReturnType<typeof useTextSize>
