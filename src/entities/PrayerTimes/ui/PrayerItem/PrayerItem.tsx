import type { TodayPrayerTime } from 'entities/PrayerTimes/model/types'
import { PRAYER_ICONS } from 'entities/PrayerTimes/utils/prayerIcons'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from '../PrayerTimes/PrayerTimes.module.scss'

interface PrayerItemProps {
  prayer: TodayPrayerTime
  isPassed: boolean
  /** How much of it has passed, from 0 to 1. Only the current prayer has it. */
  passed?: number
  /** When it comes. Only the next prayer has it. */
  soon?: string
}

const ARABIC: Record<string, string> = {
  Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء',
}

export const PrayerItem = ({ prayer: { key, prayer, time }, isPassed, passed, soon }: PrayerItemProps) => {
  const { t } = useTranslation()
  const Icon = PRAYER_ICONS[key]
  const isCurrent = passed !== undefined

  return (
    <li className={styles.prayerItem} aria-current={isCurrent ? 'time' : undefined}
      data-passed={isPassed || undefined} data-soon={!!soon || undefined}>
      <i className={styles.icon} aria-hidden="true">{Icon && <Icon size={22} strokeWidth={1.8} />}</i>
      <div className={styles.names}>
        <b>{t(prayer)}{isCurrent && <small>{t('сейчас')}</small>}</b>
        {soon ? <em>{soon}</em> : <span lang="ar" dir="rtl">{ARABIC[key]}</span>}
      </div>
      <time>{time}</time>
      {isCurrent && <div className={styles.passed} aria-hidden="true"><i style={{ width: `${passed * 100}%` }} /></div>}
    </li>
  )
}
