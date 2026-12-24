import { useEffect } from 'react'
import { useStoredState } from 'shared/hooks/useStoredState'

/** An iPhone gives the tilt only after a question, and lets ask it only on a press. */
interface AskingEvent { requestPermission?: () => Promise<string> }

const sensor = 'DeviceOrientationEvent' in window ? window.DeviceOrientationEvent as unknown as AskingEvent : null
// Chrome has this request too, but says yes to it at once. An iPad calls itself a Mac.
const mustAsk = !!sensor?.requestPermission && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
// Without https the browser does not have it at all.
const canTilt = !!sensor && window.matchMedia('(pointer: coarse)').matches
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

const ask = async () => {
  try {
    return !mustAsk || await sensor!.requestPermission!() === 'granted'
  } catch {
    return false
  }
}

/** Whether the mosque moves as the phone is tilted. Where the phone asks nothing, it does from the start. */
export const useTilt = () => {
  const [tilt, setTilt] = useStoredState('prayer-scene-tilt', !mustAsk)

  // After the page is opened anew an iPhone wants to be asked again.
  useEffect(() => {
    if (!tilt || !canTilt || !mustAsk) return
    const again = () => void ask()
    window.addEventListener('click', again, { once: true })
    return () => window.removeEventListener('click', again)
  }, [tilt])

  return {
    canTilt,
    tilt: tilt && canTilt,
    setTilt: async (value: boolean) => setTilt(value && await ask()),
  }
}
