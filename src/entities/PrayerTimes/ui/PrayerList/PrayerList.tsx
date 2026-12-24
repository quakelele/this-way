import { Spin } from 'antd'
import type { NextPrayer } from 'entities/PrayerTimes/model/types'
import { shortDuration } from 'entities/PrayerTimes/utils/helpers'
import type { ScheduledPrayer } from 'entities/PrayerTimes/utils/helpers'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from '../PrayerTimes/PrayerTimes.module.scss'
import { PrayerItem } from '../PrayerItem/PrayerItem'

interface PrayerListProps {
  prayers: ScheduledPrayer[]
  /** With the days around, to know the prayer after Isha. */
  schedule: ScheduledPrayer[]
  now: number
  currentPrayer: string | null
  nextPrayer: NextPrayer | null
  isLoading: boolean
}

export const PrayerList = ({ prayers, schedule, now, currentPrayer, nextPrayer, isLoading }: PrayerListProps) => {
  const { t } = useTranslation()
  if (isLoading) return <Spin size="small" />
  if (!prayers.length) return <p>{t('Нет данных о молитвах')}</p>

  const to = schedule.find(({ timestamp }) => timestamp > now)
  // After Isha the list is still of today, and the next one is not in it.
  const isTomorrow = !!to && to.timestamp > prayers[prayers.length - 1].timestamp
  const left = nextPrayer ? shortDuration(nextPrayer.diff, t) : ''

  return (
    <ul className={styles.prayerList}>
      {prayers.map(prayer => {
        const isCurrent = currentPrayer === prayer.key
        const isNext = !isCurrent && nextPrayer?.key === prayer.key
        return (
          <PrayerItem
            key={prayer.key}
            prayer={prayer}
            isPassed={!isCurrent && !isNext && prayer.timestamp <= now}
            isCurrent={isCurrent}
            soon={!isNext ? undefined : isTomorrow ? t('завтра') : left ? t('через {{time}}').replace('{{time}}', left) : t('сейчас')}
          />
        )
      })}
    </ul>
  )
}
