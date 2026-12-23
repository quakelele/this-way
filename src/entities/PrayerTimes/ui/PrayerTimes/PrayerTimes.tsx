import { Alert, Button } from 'antd'
import styles from './PrayerTimes.module.scss'
import { usePrayerTimes } from 'entities/PrayerTimes/hooks/usePrayerTimes'
import { PrayerHeader } from '../PrayerHeader/PrayerHeader'
import { PrayerSky } from '../PrayerSky/PrayerSky'
import { WeatherLine } from '../WeatherLine/WeatherLine'
import { MosqueView } from '../PrayerDesk/MosqueView'
import { useSceneChoice } from 'entities/PrayerTimes/hooks/useSceneChoice'
import { SceneSettings } from '../SceneSettings/SceneSettings'
import { SunPath } from '../SunPath/SunPath'
import { PrayerMonth } from '../PrayerMonth/PrayerMonth'
import { PrayerList } from '../PrayerList/PrayerList'
import { useWeather } from 'entities/PrayerTimes/hooks/useWeather'
import { polarSky, skyAt, timeOfSky } from 'entities/PrayerTimes/utils/sky'
import { sceneWeather } from 'entities/PrayerTimes/utils/weather'
import { getCurrentPrayer, getNextPrayer } from 'entities/PrayerTimes/utils/helpers'
import { useTranslation } from 'shared/hooks/useTranslation'

export const PrayerTimes = ({ onEditLocation }: { onEditLocation: () => void }) => {
  const {
    location, currentTime, todayPrayerTimes, schedule, isPolar, loading, failed, retry,
  } = usePrayerTimes()
  const { t } = useTranslation()
  const currentPrayer = getCurrentPrayer(schedule, currentTime)
  const weather = useWeather(location)
  const polar = isPolar && location ? polarSky(location.lat, currentTime.month()) : undefined
  const sky = skyAt(schedule, currentTime.valueOf(), polar)
  const choice = useSceneChoice('phone')
  const nextPrayer = getNextPrayer(schedule, currentTime, t)

  return (
    <div className={styles.container}>
      <PrayerSky time={timeOfSky(sky)} {...sceneWeather(weather)} scene={choice.live && (
        <MosqueView sky={loading ? null : { ...sky, ...sceneWeather(weather) }} schedule={schedule} place={location}
          isPolar={isPolar} people={choice.people} show={choice.show} live isPhone />
      )}>
        <PrayerHeader
          currentTime={currentTime}
          nextPrayer={nextPrayer}
          location={location}
          onEditLocation={onEditLocation}
          settings={<SceneSettings choice={choice} className={styles.settings} />}
        >
          {weather && <WeatherLine weather={weather} />}
        </PrayerHeader>
        {!isPolar && !choice.live && <SunPath schedule={schedule} now={currentTime.valueOf()} />}
      </PrayerSky>
      {isPolar && (
        <Alert className={styles.notice} type="warning" showIcon message={t('Здесь солнце сейчас не заходит или не восходит. Время примерное, уточните его в своей мечети')} />
      )}
      {!location ? (
        <Button type="primary" size="large" onClick={onEditLocation}>{t('Выбрать город')}</Button>
      ) : failed ? (
        <Alert
          type="error"
          showIcon
          message={t('Не удалось загрузить расписание')}
          action={<Button size="small" onClick={() => void retry()}>{t('Повторить')}</Button>}
        />
      ) : (
        <PrayerList prayers={todayPrayerTimes} schedule={schedule} now={currentTime.valueOf()}
          currentPrayer={currentPrayer} nextPrayer={nextPrayer} isLoading={loading} />
      )}
      {location && todayPrayerTimes.length > 0 && (
        <PrayerMonth location={location} today={currentTime} prayers={todayPrayerTimes} />
      )}
    </div>
  )
}
