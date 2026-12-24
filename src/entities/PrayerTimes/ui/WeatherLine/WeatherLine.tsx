import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudRainWind, CloudSnow, CloudSun, Moon, Sun,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Weather } from 'entities/PrayerTimes/utils/weather'
import { weatherName } from 'entities/PrayerTimes/utils/weather'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './WeatherLine.module.scss'

const ICONS: Record<string, LucideIcon> = {
  'ясно': Sun, 'малооблачно': CloudSun, 'пасмурно': Cloud, 'туман': CloudFog, 'морось': CloudDrizzle,
  'дождь': CloudRain, 'ливень': CloudRainWind, 'снег': CloudSnow, 'гроза': CloudLightning,
}
const AT_NIGHT: Record<string, LucideIcon> = { 'ясно': Moon, 'малооблачно': CloudMoon }

/** Like "+9° rain", with a sign of the weather. */
export const WeatherLine = ({ weather, isNight }: { weather: Weather; isNight: boolean }) => {
  const { t } = useTranslation()
  const name = weatherName(weather.code)
  const Icon = (isNight && AT_NIGHT[name]) || ICONS[name]
  return (
    <p className={styles.weather}>
      <Icon size={20} strokeWidth={2} aria-hidden="true" />
      <b>{weather.temperature > 0 && '+'}{weather.temperature}°</b> <span>{t(name)}</span>
    </p>
  )
}
