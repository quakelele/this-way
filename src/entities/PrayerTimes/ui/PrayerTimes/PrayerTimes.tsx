import { Alert, Button } from 'antd'
import styles from './PrayerTimes.module.scss'
import { usePrayerTimes } from 'entities/PrayerTimes/hooks/usePrayerTimes'
import { PrayerHeader } from '../PrayerHeader/PrayerHeader'
import { PrayerList } from '../PrayerList/PrayerList'
import { getCurrentPrayer, getNextPrayer } from 'entities/PrayerTimes/utils/helpers'
import { useTranslation } from 'shared/hooks/useTranslation'

export const PrayerTimes = ({ onEditLocation }: { onEditLocation: () => void }) => {
  const {
    location, currentTime, todayPrayerTimes, tomorrowPrayerTimes, todayFetching, todayError, retry,
  } = usePrayerTimes()
  const { t } = useTranslation()
  const currentPrayer = getCurrentPrayer(todayPrayerTimes, currentTime)
  const nextPrayer = getNextPrayer([...todayPrayerTimes, ...tomorrowPrayerTimes], currentTime, t)

  return (
    <div className={styles.container}>
      <PrayerHeader
        currentTime={currentTime}
        nextPrayer={nextPrayer}
        location={location}
        onEditLocation={onEditLocation}
      />
      {todayError ? (
        <Alert
          type="error"
          showIcon
          message={t('Не удалось загрузить расписание')}
          action={<Button size="small" onClick={() => void retry()}>{t('Повторить')}</Button>}
        />
      ) : (
        <PrayerList prayers={todayPrayerTimes} currentPrayer={currentPrayer}
          nextPrayer={nextPrayer?.key ?? null} isLoading={todayFetching} />
      )}
    </div>
  )
}
