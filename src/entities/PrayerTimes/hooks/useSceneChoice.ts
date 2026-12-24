import { useEffect, useState } from 'react'
import { SHOW_LENGTH } from 'entities/PrayerTimes/utils/show'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useTilt } from './useTilt'

/** `light` is the composition, a picture laid out in depth, `full` the 3D model with people and flags, `photo` stands still. */
export type SceneKind = 'light' | 'full' | 'photo'

/** A longer phrase between the minarets could not be read. The scene cuts it at the same length. */
export const WORD_LENGTH = 60

/** What the user wants to see of the mosque. */
export const useSceneChoice = (screen: 'desk' | 'phone') => {
  const [kind, setKind] = useStoredState<SceneKind>(`prayer-scene-${screen}`, 'light')
  const [word, setWord] = useStoredState('prayer-scene-word', 'SALAM')
  const [hasWord, setHasWord] = useStoredState('prayer-scene-word-on', true)
  const tilting = useTilt()
  // Not everyone approves of pictures of people.
  const [people, setPeople] = useStoredState('prayer-scene-people', true)
  /** When the show of the prayer began, by performance.now(). */
  const [show, setShow] = useState<number | null>(null)

  useEffect(() => {
    if (show === null) return
    const timer = window.setTimeout(() => setShow(null), SHOW_LENGTH * 1000)
    return () => window.clearTimeout(timer)
  }, [show])

  return {
    ...tilting,
    kind, live: kind !== 'photo', word, hasWord, people, show, setWord, setHasWord, setPeople,
    setKind: (value: SceneKind) => { setKind(value); setShow(null) },
    toggleShow: () => setShow(show === null ? performance.now() : null),
    isPhone: screen === 'phone',
  }
}
