import dayjs from 'dayjs'
import { skipToken } from '@reduxjs/toolkit/query'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { useGetPrayerMonthQuery } from 'entities/LocationSetting/api/locationApi'
import { useCurrentTime } from '../utils/helpers'
import { isPolarDay, parsePrayers } from '../utils/schedule'

/** What to ask for to have a month of prayers in this place. */
export const monthQuery = (location: PrayerLocation | null, month: string) => location?.verifiedAt ? {
  month, latitude: location.lat, longitude: location.lng, method: location.method,
  hanafiAsr: location.hanafiAsr, timezone: location.timezone,
} : skipToken

export function usePrayerTimes() {
  const location = useSelector((state: RootState) => state.locationForm.location)
  const zone = location?.verifiedAt ? location.timezone : undefined
  const currentTime = useCurrentTime(zone)
  const date = currentTime.format('YYYY-MM-DD')
  const dayAt = (days: number) => dayjs.utc(date).add(days, 'day').format('YYYY-MM-DD')
  const [yesterday, tomorrow] = [dayAt(-1), dayAt(1)]
  const monthOf = (day: string) => day.slice(0, 7)
  const query = (month: string, needed = true) => needed ? monthQuery(location, month) : skipToken

  const month = monthOf(date)
  // The next month is asked for a week before, so that it is there without the internet.
  const nextMonth = monthOf(dayAt(7))
  const current = useGetPrayerMonthQuery(query(month))
  const next = useGetPrayerMonthQuery(query(nextMonth, nextMonth !== month))
  const previous = useGetPrayerMonthQuery(query(monthOf(yesterday), monthOf(yesterday) !== month))
  const days = { ...previous.currentData, ...current.currentData, ...next.currentData }
  const prayersOf = (day: string) => zone ? parsePrayers(days[day], zone) : []
  const todayPrayerTimes = prayersOf(date)

  return {
    location,
    currentTime,
    todayPrayerTimes,
    /** With the days around: after midnight it is still Isha of yesterday. */
    schedule: [...prayersOf(yesterday), ...todayPrayerTimes, ...prayersOf(tomorrow)],
    isPolar: isPolarDay(days[date]),
    loading: current.isFetching && !current.currentData,
    failed: current.isError,
    retry: current.refetch,
  }
}
