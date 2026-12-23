import dayjs from 'dayjs'
import { PRAYER_TYPES } from '../libs/prayerTypes'
import type { DayTimings } from '../model/types'
import type { ScheduledPrayer } from './helpers'

const MINUTE = 60000

/** The prayers of a day in their order. */
export function parsePrayers(timings: DayTimings | undefined, zone: string): ScheduledPrayer[] {
  if (!timings) return []
  const noon = Date.parse(timings.Dhuhr)
  return PRAYER_TYPES.flatMap(({ key, label }) => {
    let timestamp = Date.parse(timings[key])
    if (!Number.isFinite(timestamp)) return []
    // In the north the sun sets late in summer, and Isha after midnight comes with the date of the same day.
    if (['Asr', 'Maghrib', 'Isha'].includes(key) && timestamp < noon) timestamp = dayjs(timestamp).add(1, 'day').valueOf()

    return [{
      key, prayer: label, time: dayjs(timestamp).tz(zone).format('HH:mm'),
      timestamp, isBanner: false, bannerText: '',
    }]
  }).sort((a, b) => a.timestamp - b.timestamp)
}

/** Beyond the polar circle the sun may not rise or not set: the service then gives one moment for both. */
export const isPolarDay = (timings: DayTimings | undefined) =>
  !!timings && Math.abs(Date.parse(timings.Maghrib) - Date.parse(timings.Sunrise)) < 2 * MINUTE
