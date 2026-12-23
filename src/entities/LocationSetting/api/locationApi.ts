import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { AladhanMonthResponse, PrayerMonth, PrayerMonthQuery } from 'entities/PrayerTimes/model/types'

const CACHE_KEY = 'prayer_times_by_month'
const FRESH_FOR = 7 * 24 * 60 * 60 * 1000
interface CacheEntry { key: string; savedAt: number; month: PrayerMonth }

function readCache(): CacheEntry[] {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]')
    return Array.isArray(cache) ? cache.filter(entry => entry?.key && entry.month) : []
  } catch {
    return []
  }
}

function writeCache(entry: CacheEntry) {
  try {
    const others = readCache().filter(({ key }) => key !== entry.key)
    localStorage.setItem(CACHE_KEY, JSON.stringify([entry, ...others].slice(0, 6)))
    // The cache of the version that asked for every day on its own.
    localStorage.removeItem('prayer_times_by_date')
  } catch {
    // The live response still works if browser storage is unavailable.
  }
}

/** Only the prayers of each day: the whole response of a month takes 50 KB. */
function monthOf(response: AladhanMonthResponse | undefined): PrayerMonth | null {
  if (response?.code !== 200 || !Array.isArray(response.data)) return null
  const days = response.data.flatMap(({ date, timings }) => {
    const day = date?.gregorian?.date?.split('-').reverse().join('-')
    if (!day || !timings) return []
    const { Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha } = timings
    return [[day, { Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha }] as const]
  })
  return days.length ? Object.fromEntries(days) : null
}

export const locationApi = createApi({
  reducerPath: 'locationApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'https://api.aladhan.com/v1/', timeout: 12000 }),
  endpoints: builder => ({
    /** A whole month at once, so that the timetable is there without the internet too. */
    getPrayerMonth: builder.query<PrayerMonth, PrayerMonthQuery>({
      async queryFn({ month, latitude, longitude, method, hanafiAsr, timezone }, _api, _extra, fetchWithBQ) {
        const key = JSON.stringify([month, latitude, longitude, method, hanafiAsr, timezone])
        const cached = readCache().find(entry => entry.key === key)
        if (cached && Date.now() - cached.savedAt < FRESH_FOR) return { data: cached.month }

        const params = {
          latitude, longitude, method, school: hanafiAsr ? 1 : 0, timezonestring: timezone, iso8601: true,
        }
        const result = await fetchWithBQ({ url: `calendar/${month.replace('-', '/')}`, params })
        const loaded = monthOf(result.data as AladhanMonthResponse | undefined)
        if (loaded) {
          writeCache({ key, savedAt: Date.now(), month: loaded })
          return { data: loaded }
        }
        if (cached) return { data: cached.month }
        return { error: result.error ?? { status: 'CUSTOM_ERROR', error: 'Invalid prayer schedule' } }
      },
    }),
  }),
})

export const { useGetPrayerMonthQuery } = locationApi
