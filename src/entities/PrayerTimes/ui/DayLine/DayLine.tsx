import type { CSSProperties } from 'react'
import { Moon, Sun } from 'lucide-react'
import type { NextPrayer } from 'entities/PrayerTimes/model/types'
import type { ScheduledPrayer } from 'entities/PrayerTimes/utils/helpers'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './DayLine.module.scss'

interface DayLineProps {
  prayers: ScheduledPrayer[]
  now: number
  current: string | null
  next: NextPrayer | null
  /** How long it is until the next prayer. */
  left: string
}

/** The names need some room, however close the prayers are. */
const GAP = 0.125
/** The night goes before the first dot and after the last one. */
const NIGHT = 8 * 60 * 60 * 1000

/** Where the dots are, from 0 to 1: as in the day itself, but not closer than GAP. */
const placesOf = (times: number[]) => {
  const whole = times[times.length - 1] - times[0]
  const steps = times.slice(1).map((time, i) => whole > 0 ? (time - times[i]) / whole : 0)
  const spare = steps.reduce((sum, step) => sum + Math.max(0, step - GAP), 0)
  const free = 1 - GAP * steps.length
  let place = 0
  return [0, ...steps.map(step => place += GAP + (spare ? Math.max(0, step - GAP) / spare * free : free / steps.length))]
}

/** The day as a line from Fajr to Isha: what has passed is filled, and the sun or the moon stands at this moment. */
export const DayLine = ({ prayers, now, current, next, left }: DayLineProps) => {
  const { t } = useTranslation()
  const times = prayers.map(({ timestamp }) => timestamp)
  const places = placesOf(times)
  const last = times.length - 1
  const after = times.findIndex(time => time > now)
  // Below 0 and above 1 are the tails of the line: see the styles.
  const place = after === 0 ? -Math.min(1, (times[0] - now) / NIGHT)
    : after === -1 ? 1 + Math.min(1, (now - times[last]) / NIGHT)
      : places[after - 1] + (now - times[after - 1]) / (times[after] - times[after - 1]) * (places[after] - places[after - 1])
  const inside = Math.min(1, Math.max(0, place))
  const sunrise = prayers.find(({ key }) => key === 'Sunrise')
  const sunset = prayers.find(({ key }) => key === 'Maghrib')
  const isDay = !!sunrise && !!sunset && now >= sunrise.timestamp && now < sunset.timestamp
  const Light = isDay ? Sun : Moon

  return (
    <div className={styles.card} style={{ '--inside': inside, '--outside': place - inside } as CSSProperties}>
      <div className={styles.line} aria-hidden="true"><i /></div>
      <ul className={styles.prayers}>
        {prayers.map(({ key, prayer, time, timestamp }, i) => {
          const isCurrent = current === key
          const isNext = !isCurrent && next?.key === key
          return (
            <li key={key} style={{ '--place': places[i] } as CSSProperties} data-passed={timestamp <= now || undefined}
              data-next={isNext || undefined} aria-current={isCurrent ? 'time' : undefined}>
              <i aria-hidden="true" />
              <b>{t(prayer)}</b>
              <time>{time}</time>
              <small>{isCurrent ? t('сейчас') : isNext && left ? t('через {{time}}').replace('{{time}}', left) : ''}</small>
            </li>
          )
        })}
      </ul>
      <span className={styles.light} aria-hidden="true"><Light size={16} fill="currentColor" /></span>
    </div>
  )
}
