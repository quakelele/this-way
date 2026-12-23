import type { ReactNode } from 'react'
import type { SceneState } from 'assets/3dtimes/scene'
import type { TimeOfSky } from 'entities/PrayerTimes/utils/sky'
import { Precipitation } from './Precipitation'
import styles from './PrayerSky.module.scss'

interface PrayerSkyProps {
  time: TimeOfSky
  weather: SceneState['weather']
  wind: number
  /** The live mosque in place of the drawn one. */
  scene?: ReactNode
  children: ReactNode
}

/** The top of the card on a phone: a drawn sky of this moment with the weather outside. */
export const PrayerSky = ({ time, weather, wind, scene, children }: PrayerSkyProps) => (
  <div className={styles.sky} data-sky={time} data-weather={weather} data-live={!!scene || undefined}>
    {scene || <>
    <div className={styles.day} aria-hidden="true" />
    <div className={styles.night} aria-hidden="true" />
    <div className={styles.air} aria-hidden="true">
      {time === 'night' && weather === 'clear' && <i className={styles.stars} />}
      {weather !== 'clear' && <><i className={styles.cloud} /><i className={styles.cloud} /><i className={styles.cloud} /></>}
      {(weather === 'rain' || weather === 'snow') && <Precipitation kind={weather} wind={wind} />}
    </div>
    </>}
    {children}
  </div>
)
