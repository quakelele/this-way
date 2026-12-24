import { useStoredState } from 'shared/hooks/useStoredState'
import { textLookOf } from '../lib/textLook'
import type { TextLook } from '../lib/textLook'

export const useTextLook = () => {
  const [stored, setStored] = useStoredState<Partial<TextLook> | null>('quran-text-look', null)
  const look = textLookOf(stored)
  const change = (part: Partial<TextLook>) => setStored(previous => ({ ...textLookOf(previous), ...part }))
  return [look, change] as const
}
