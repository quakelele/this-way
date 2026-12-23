import { useEffect, useState } from 'react'
import { SHOW_LENGTH } from 'entities/PrayerTimes/utils/show'
import { useStoredState } from 'shared/hooks/useStoredState'

/** What the user wants to see of the mosque. On a phone the live scene is off at first: it needs a lot of the battery. */
export const useSceneChoice = (screen: 'desk' | 'phone') => {
  const [live, setLive] = useStoredState(`prayer-scene-3d-${screen}`, screen === 'desk')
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
    live, people, show, setPeople,
    setLive: (value: boolean) => { setLive(value); setShow(null) },
    toggleShow: () => { setLive(true); setShow(show === null ? performance.now() : null) },
    isPhone: screen === 'phone',
  }
}
