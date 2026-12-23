import type { ReactNode } from 'react'
import { ChevronDown, Clock, MapPin } from 'lucide-react'
import type { Dayjs } from 'dayjs'
import type { NextPrayer } from 'entities/PrayerTimes/model/types'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { UNKNOWN_CITY } from 'entities/LocationSetting/lib/places'
import styles from '../PrayerTimes/PrayerTimes.module.scss'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useLocalizedDate } from 'shared/hooks/useLocalizedDate'

interface PrayerHeaderProps {
  currentTime: Dayjs
  nextPrayer: NextPrayer | null
  location: PrayerLocation | null
  onEditLocation: () => void
  /** Beside the city. */
  settings?: ReactNode
  /** Under the date. */
  children?: ReactNode
}

export const PrayerHeader = ({
  currentTime, nextPrayer, location, onEditLocation, settings, children,
}: PrayerHeaderProps) => {
  const { t } = useTranslation()
  const city = location && (location.isGuess || location.city === UNKNOWN_CITY) ? t(location.city) : location?.city
  const localizedDate = useLocalizedDate(currentTime)
  const remaining = nextPrayer?.remaining
  const duration = nextPrayer?.duration
  // «До Магриб: Осталось 41 минута» goes in two lines.
  const [title, left] = remaining?.includes(': ') ? remaining.split(': ') : [undefined, remaining]
  const durationStart = left && duration ? left.indexOf(duration) : -1

  return (
    <div className={styles.header}>
      <div className={styles.locationBar}>
        <button type="button" className={styles.city} onClick={onEditLocation}>
          <MapPin className={styles.pin} size={17} aria-hidden="true" />
          <span>{city || t('Город не выбран')}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        {settings}
      </div>

      <div className={styles.time}>{location?.verifiedAt ? currentTime.format('HH:mm') : '—'}</div>
      {location?.verifiedAt && <div className={styles.date}>{localizedDate}{children}</div>}

      {left && (
        <div className={styles.nextPrayer}>
          <i><Clock size={18} aria-hidden="true" /></i>
          <span>
            {title && <small>{title}</small>}
            {durationStart >= 0 && duration ? (
              <>{left.slice(0, durationStart)}<strong>{duration}</strong>{left.slice(durationStart + duration.length)}</>
            ) : left}
          </span>
        </div>
      )}
    </div>
  )
}
