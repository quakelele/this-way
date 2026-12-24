import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { SceneState } from 'assets/3dtimes/scene'
import dayClear from 'assets/prayer-sky/day-clear.webp'
import dayCloudy from 'assets/prayer-sky/day-cloudy.webp'
import daySnow from 'assets/prayer-sky/day-snow.webp'
import nightClear from 'assets/prayer-sky/night-clear.webp'
import nightCloudy from 'assets/prayer-sky/night-cloudy.webp'
import nightSnow from 'assets/prayer-sky/night-snow.webp'
import sunriseClear from 'assets/prayer-sky/sunrise-clear.webp'
import sunsetClear from 'assets/prayer-sky/sunset-clear.webp'
import sunsetCloudy from 'assets/prayer-sky/sunset-cloudy.webp'
import styles from './PrayerSky.module.scss'

const isNightAt = (phi: number) => phi < -0.45 || phi > 1.35

const pictureOf = (phi: number, weather: SceneState['weather']) => {
  const isNight = isNightAt(phi)
  const isLow = phi < 0.12 || phi > 0.86
  if (weather === 'snow') return isNight ? nightSnow : daySnow
  if (weather === 'clear') return isNight ? nightClear : !isLow ? dayClear : phi < 0.5 ? sunriseClear : sunsetClear
  return isNight ? nightCloudy : isLow ? sunsetCloudy : dayCloudy
}

/** The mosque as a photograph on the whole screen. Only the one of this moment is loaded. */
export const SkyPicture = ({ phi, weather }: { phi: number; weather: SceneState['weather'] }) => {
  const wanted = pictureOf(phi, weather)
  const [shown, setShown] = useState<string | null>(null)

  // The new one comes over the old one when it is here.
  useEffect(() => {
    let gone = false
    const image = new Image()
    image.src = wanted
    image.decode().then(() => { if (!gone) setShown(wanted) }).catch(() => {})
    return () => { gone = true }
  }, [wanted])

  return (
    <div className={styles.picture} data-weather={weather} data-night={isNightAt(phi) || undefined} aria-hidden="true">
      <AnimatePresence>
        {shown && (
          <motion.img key={shown} src={shown} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            // The old one stays under the new one until the end, so nothing shines through.
            exit={{ opacity: 1, transition: { duration: 1.6 } }} transition={{ duration: 1.6 }} />
        )}
      </AnimatePresence>
    </div>
  )
}
