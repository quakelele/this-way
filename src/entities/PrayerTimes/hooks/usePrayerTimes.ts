import dayjs from 'dayjs'
import { skipToken } from '@reduxjs/toolkit/query'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useGetDayPrayerQuery } from 'entities/LocationSetting/api/locationApi'
import { useCurrentTime } from '../utils/helpers'
import type { ScheduledPrayer } from '../utils/helpers'
import type { AladhanTodayResponse } from '../model/types'
import { PRAYER_TYPES } from '../libs/prayerTypes'

function parsePrayers(response: AladhanTodayResponse | undefined, zone: string): ScheduledPrayer[] {
  if (!response) return []
  return PRAYER_TYPES.flatMap(({ key, label }) => {
    const value = response.data.timings[key]
    const timestamp = typeof value === 'string' ? Date.parse(value) : NaN
    if (!Number.isFinite(timestamp)) return []

    return [{
      key, prayer: label, time: dayjs(timestamp).tz(zone).format('HH:mm'),
      timestamp, isBanner: false, bannerText: '',
    }]
  }).sort((a, b) => a.timestamp - b.timestamp)
}

export function usePrayerTimes() {
  const location = useSelector((state: RootState) => state.locationForm.location)
  const zone = location?.verifiedAt ? location.timezone : undefined
  const currentTime = useCurrentTime(zone)
  const date = currentTime.format('YYYY-MM-DD')
  const tomorrow = dayjs.utc(date).add(1, 'day').format('YYYY-MM-DD')
  const query = location && zone
    ? { latitude: location.lat, longitude: location.lng, method: location.method, timezone: zone }
    : null

  const today = useGetDayPrayerQuery(query ? { ...query, date } : skipToken)
  // Fetch tomorrow only once the last event of today is near or has passed.
  const todayPrayerTimes = zone ? parsePrayers(today.currentData, zone) : []
  const lastPrayer = todayPrayerTimes[todayPrayerTimes.length - 1]
  const needsTomorrow = lastPrayer && lastPrayer.timestamp - currentTime.valueOf() <= 60000
  const nextDay = useGetDayPrayerQuery(query && needsTomorrow ? { ...query, date: tomorrow } : skipToken)
  const tomorrowPrayerTimes = zone ? parsePrayers(nextDay.currentData, zone) : []

  return {
    location,
    currentTime,
    todayPrayerTimes,
    tomorrowPrayerTimes,
    todayFetching: today.isFetching,
    todayError: today.isError,
    retry: today.refetch,
  }
}
