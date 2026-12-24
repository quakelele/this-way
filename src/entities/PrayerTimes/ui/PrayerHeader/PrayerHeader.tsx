import type { ReactNode } from 'react'
import { useFitWidth } from 'entities/PrayerTimes/hooks/useFitWidth'
import { ChevronDown, MapPin } from 'lucide-react'
import type { Dayjs } from 'dayjs'
import type { NextPrayer } from 'entities/PrayerTimes/model/types'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { UNKNOWN_CITY } from 'entities/LocationSetting/lib/places'
import { WavingFlag } from '../WavingFlag/WavingFlag'
import styles from '../PrayerTimes/PrayerTimes.module.scss'
import { useTranslation } from 'shared/hooks/useTranslation'
import { shortDuration } from 'entities/PrayerTimes/utils/helpers'
import { PRAYER_ICONS } from 'entities/PrayerTimes/utils/prayerIcons'
import type { clothsOf } from 'entities/PrayerTimes/utils/cloths'
import { hijriDate } from 'entities/PrayerTimes/utils/hijri'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import 'dayjs/locale/ru'
import 'dayjs/locale/az'

/** «До Восхода 1 час»: the names change their endings. */
const BEFORE: Record<string, string> = {
  Fajr: 'До Фаджра', Sunrise: 'До Восхода', Dhuhr: 'До Зухра', Asr: 'До Асра', Maghrib: 'До Магриба', Isha: 'До Иши',
}

interface PrayerHeaderProps {
  currentTime: Dayjs
  nextPrayer: NextPrayer | null
  location: PrayerLocation | null
  onEditLocation: () => void
  /** The place is being found, or it could not be. */
  status: string | null
  /** Beside the city. */
  settings?: ReactNode
  /** For the flags, metres per second. */
  wind: number
  /** The colours of the flags. */
  cloths: ReturnType<typeof clothsOf>
  /** The weather, on the second flag. */
  children?: ReactNode
}

export const PrayerHeader = ({
  currentTime, nextPrayer, location, onEditLocation, status, settings, wind, cloths, children,
}: PrayerHeaderProps) => {
  const { t } = useTranslation()
  const city = location && (location.isGuess || location.city === UNKNOWN_CITY) ? t(location.city) : location?.city
  const lang = useSelector((state: RootState) => state.language.lang.localLanguage) || 'ru'
  const left = nextPrayer && shortDuration(nextPrayer.diff, t)
  const Icon = nextPrayer && PRAYER_ICONS[nextPrayer.key]
  const hijri = hijriDate(currentTime, t).replace(/ \d+$/, '')
  const date = location?.verifiedAt && [currentTime.locale(lang).format('D MMMM'), hijri].filter(Boolean).join(', ')
  const [clock, under] = useFitWidth(date)

  return (
    <div className={styles.header}>
      <div className={styles.locationBar}>
        <button type="button" className={styles.city} onClick={onEditLocation}>
          <MapPin className={styles.pin} size={17} aria-hidden="true" />
          <span>{city || t('Город не выбран')}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        <small aria-live="polite">{status}</small>
        {settings}
      </div>

      <div className={styles.column}>
      <div className={styles.time} ref={clock}>{location?.verifiedAt ? currentTime.format('HH:mm') : '—'}</div>
      {date && <p className={styles.date} ref={under}>{date}</p>}
      <div className={styles.flags}>
      {nextPrayer && (
        <WavingFlag className={styles.next} colors={cloths.next} wind={wind}>
          {Icon && <i aria-hidden="true"><Icon size={18} strokeWidth={1.8} /></i>}
          <span>{t(left ? BEFORE[nextPrayer.key] : nextPrayer.prayer)}</span>
          <b>{left || t('сейчас')}</b>
        </WavingFlag>
      )}
      {location?.verifiedAt && children && <WavingFlag className={styles.weather} colors={cloths.weather} seed={5} wind={wind}>{children}</WavingFlag>}
      </div>
      </div>
    </div>
  )
}
