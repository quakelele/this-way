import type { ReactNode } from 'react'
import type { SceneState } from 'assets/3dtimes/scene'
import type { TimeOfSky } from 'entities/PrayerTimes/utils/sky'
import { Precipitation } from './Precipitation'
import styles from './PrayerSky.module.scss'

interface PrayerSkyProps {
  time: TimeOfSky
  weather: SceneState['weather']
  wind: number
  /** How strong the rain or the snow is, 0 to 1. */
  amount: number
  /** The live mosque in place of the drawn one. */
  scene?: ReactNode
  children: ReactNode
}

/** The top of the page on a phone: the live mosque or the weather over SkyPicture, and the words. */
export const PrayerSky = ({ time, weather, wind, amount, scene, children }: PrayerSkyProps) => (
  <div className={styles.sky} data-sky={time} data-weather={weather} data-live={!!scene || undefined}>
    {scene || (
    <div className={styles.air} aria-hidden="true">
      {(weather === 'rain' || weather === 'snow') && <Precipitation kind={weather} wind={wind} amount={amount} />}
    </div>
    )}
    {children}
  </div>
)
