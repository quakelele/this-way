import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { AladhanTodayResponse, PrayerQueryBase } from 'entities/PrayerTimes/model/types'

const CACHE_KEY = 'prayer_times_by_date'
type CacheEntry = { key: string; response: AladhanTodayResponse }

function readCache(): CacheEntry[] {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]')
    return Array.isArray(cache) ? cache : []
  } catch {
    return []
  }
}

export const locationApi = createApi({
  reducerPath: 'locationApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'https://api.aladhan.com/v1/', timeout: 12000 }),
  endpoints: builder => ({
    getDayPrayer: builder.query<AladhanTodayResponse, PrayerQueryBase & { date: string }>({
      async queryFn({ date, latitude, longitude, method, timezone }, _api, _extra, fetchWithBQ) {
        const localDate = date.split('-').reverse().join('-')
        const params = { latitude, longitude, method, timezonestring: timezone, iso8601: true }
        const key = JSON.stringify([date, latitude, longitude, method, timezone])
        const result = await fetchWithBQ({ url: `timings/${localDate}`, params })
        const response = result.data as AladhanTodayResponse | undefined

        if (response?.code === 200 && response.data?.timings) {
          try {
            const cache = readCache().filter(entry => entry?.key !== key)
            localStorage.setItem(CACHE_KEY, JSON.stringify([{ key, response }, ...cache].slice(0, 8)))
          } catch {
            // The live response still works if browser storage is unavailable.
          }
          return { data: response }
        }

        const cached = readCache().find(entry => entry?.key === key)?.response
        if (cached?.code === 200 && cached.data?.timings) return { data: cached }
        return { error: result.error ?? { status: 'CUSTOM_ERROR', error: 'Invalid prayer schedule' } }
      },
    }),
  }),
})

export const { useGetDayPrayerQuery } = locationApi
