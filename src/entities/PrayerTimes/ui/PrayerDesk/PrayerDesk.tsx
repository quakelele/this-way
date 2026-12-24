import { Alert, Button, Spin } from 'antd'
import { ChevronDown, MapPin } from 'lucide-react'
import { UNKNOWN_CITY } from 'entities/LocationSetting/lib/places'
import { usePrayerTimes } from 'entities/PrayerTimes/hooks/usePrayerTimes'
import { getCurrentPrayer, getNextPrayer, shortDuration } from 'entities/PrayerTimes/utils/helpers'
import { hijriDate } from 'entities/PrayerTimes/utils/hijri'
import { polarSky, skyAt, timeOfSky } from 'entities/PrayerTimes/utils/sky'
import { useLocalizedDate } from 'shared/hooks/useLocalizedDate'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useWeather } from 'entities/PrayerTimes/hooks/useWeather'
import { sceneWeather } from 'entities/PrayerTimes/utils/weather'
import { WeatherLine } from '../WeatherLine/WeatherLine'
import { DayLine } from '../DayLine/DayLine'
import { useSceneChoice } from 'entities/PrayerTimes/hooks/useSceneChoice'
import { SceneSettings } from '../SceneSettings/SceneSettings'
import { MosqueView } from './MosqueView'
import styles from './PrayerDesk.module.scss'

interface PrayerDeskProps {
  onEditLocation: () => void
  /** What is going on with the place, if it is worth telling. */
  status: string | null
}

/** The prayer times on a computer: the whole screen is a mosque under the sky of this moment. */
export const PrayerDesk = ({ onEditLocation, status }: PrayerDeskProps) => {
  const {
    location, currentTime, todayPrayerTimes, schedule, isPolar, loading, failed, retry,
  } = usePrayerTimes()
  const { t } = useTranslation()
  const weather = useWeather(location)
  const choice = useSceneChoice('desk')
  const localizedDate = useLocalizedDate(currentTime)
  const current = getCurrentPrayer(schedule, currentTime)
  const next = getNextPrayer(schedule, currentTime, t)
  const city = location && (location.isGuess || location.city === UNKNOWN_CITY) ? t(location.city) : location?.city

  const polar = isPolar && location ? polarSky(location.lat, currentTime.month()) : undefined
  const sky = loading ? null : { ...skyAt(schedule, currentTime.valueOf(), polar), ...sceneWeather(weather) }

  const left = next ? shortDuration(next.diff, t) : ''

  return (
    <div className={styles.stage}>
      <MosqueView sky={sky} schedule={schedule} place={location} isPolar={isPolar} people={choice.people} show={choice.show} kind={choice.kind} word={choice.hasWord ? choice.word : ''} />
      <div className={styles.shade} />

      <section className={styles.hero}>
        <button type="button" className={styles.city} onClick={onEditLocation} title={t('Изменить местоположение')}>
          <MapPin size={17} aria-hidden="true" />
          <span>{city || t('Выбрать город')}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
        <SceneSettings choice={choice} className={styles.settings} />
        {status && <p className={styles.status} role="status">{status}</p>}

        {next && (
          <>
            <p className={styles.next}>
              {t('{{prayer}} в {{time}}').replace('{{prayer}}', t(next.prayer)).replace('{{time}}', next.time)}
            </p>
            <h1 className={styles.left}>{left ? t('через {{time}}').replace('{{time}}', left) : t('Сейчас')}</h1>
          </>
        )}
        {location?.verifiedAt && (
          <p className={styles.date}>
            {localizedDate}, <time>{currentTime.format('HH:mm')}</time><br />{hijriDate(currentTime, t)}
          </p>
        )}
        {weather && <WeatherLine weather={weather} isNight={!!sky && timeOfSky(sky) === 'night'} />}
        {isPolar && (
          <Alert className={styles.notice} type="warning" showIcon message={t('Здесь солнце сейчас не заходит или не восходит. Время примерное, уточните его в своей мечети')} />
        )}
        {location && failed && !todayPrayerTimes.length && (
          <Alert className={styles.notice} type="error" showIcon message={t('Не удалось загрузить расписание')}
            action={<Button size="small" onClick={() => void retry()}>{t('Повторить')}</Button>} />
        )}
      </section>

      {loading ? <Spin className={styles.loading} /> : todayPrayerTimes.length > 0 && (
        <DayLine prayers={todayPrayerTimes} now={currentTime.valueOf()} current={current} next={next} left={left} />
      )}
    </div>
  )
}
