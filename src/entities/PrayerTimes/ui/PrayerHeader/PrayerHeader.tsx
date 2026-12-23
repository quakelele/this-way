import { ChevronDown, Clock, MapPin, Settings } from 'lucide-react'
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
}

export const PrayerHeader = ({
  currentTime, nextPrayer, location, onEditLocation,
}: PrayerHeaderProps) => {
  const { t } = useTranslation()
  const city = location && (location.isGuess || location.city === UNKNOWN_CITY) ? t(location.city) : location?.city
  const localizedDate = useLocalizedDate(currentTime)
  const remaining = nextPrayer?.remaining
  const duration = nextPrayer?.duration
  const durationStart = remaining && duration ? remaining.indexOf(duration) : -1

  return (
    <div className={styles.header}>
      <div className={styles.locationBar}>
        <button type="button" className={styles.city} onClick={onEditLocation}>
          <MapPin className={styles.pin} size={17} aria-hidden="true" />
          <span>{city || t('Город не выбран')}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        <button type="button" className={styles.settings} onClick={onEditLocation}
          aria-label={t('Изменить местоположение')}>
          <Settings size={18} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.time}>{location?.verifiedAt ? currentTime.format('HH:mm') : '—'}</div>
      {location?.verifiedAt && <div className={styles.date}>{localizedDate}</div>}

      {remaining && (
        <div className={styles.nextPrayer}>
          <Clock className={styles.clockIcon} size={17} aria-hidden="true" />
          <span>
            {durationStart >= 0 && duration ? (
              <>{remaining.slice(0, durationStart)}<strong>{duration}</strong>{remaining.slice(durationStart + duration.length)}</>
            ) : remaining}
          </span>
        </div>
      )}
    </div>
  )
}
