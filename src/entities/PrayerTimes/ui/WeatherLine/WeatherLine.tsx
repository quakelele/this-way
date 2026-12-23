import type { Weather } from 'entities/PrayerTimes/utils/weather'
import { weatherName } from 'entities/PrayerTimes/utils/weather'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './WeatherLine.module.scss'

/** Like "+9°, rain". */
export const WeatherLine = ({ weather }: { weather: Weather }) => {
  const { t } = useTranslation()
  return (
    <p className={styles.weather}>
      {weather.temperature > 0 && '+'}{weather.temperature}°, {t(weatherName(weather.code))}
    </p>
  )
}
