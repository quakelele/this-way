import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import {
  DEFAULT_METHOD,
  LOCATION_STORAGE_KEY,
  setPrayerLocation,
} from 'app/store/slice/locationForm'
import type { PrayerLocation } from 'app/store/slice/locationForm'

const AUTO_MAX_AGE = 60 * 60 * 1000
const NOMINATIM = 'https://nominatim.openstreetmap.org'

interface Place {
  lat: number
  lng: number
  city: string
  label?: string
}

async function readJson(url: string, signal?: AbortSignal) {
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Request failed')
  return response.json()
}

async function resolveTimezone(lat: number, lng: number, signal: AbortSignal): Promise<string> {
  const url = new URL('https://api.aladhan.com/v1/timings')
  url.search = new URLSearchParams({ latitude: String(lat), longitude: String(lng) }).toString()
  const result = await readJson(url.href, signal)
  const timezone = result?.data?.meta?.timezone
  if (typeof timezone !== 'string' || !timezone) throw new Error('Timezone missing')
  new Intl.DateTimeFormat('en', { timeZone: timezone })
  return timezone
}

export function useLocationWithSearch() {
  const dispatch = useDispatch()
  const location = useSelector((state: RootState) => state.locationForm.location)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [places, setPlaces] = useState<Place[]>([])
  const request = useRef<AbortController | null>(null)
  const autoAttemptAt = useRef<number | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  const save = useCallback((value: PrayerLocation) => {
    dispatch(setPrayerLocation(value))
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(value))
    } catch {
      // The current selection still works if the browser blocks storage.
    }
  }, [dispatch])

  const run = useCallback(async (
    operation: (signal: AbortSignal) => Promise<void>,
    errorMessage: string,
  ) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError(null)
    try {
      await operation(controller.signal)
      return !controller.signal.aborted
    } catch {
      if (!controller.signal.aborted) setError(errorMessage)
      return false
    } finally {
      if (request.current === controller && !controller.signal.aborted) {
        request.current = null
        setLoading(false)
      }
    }
  }, [])

  const applyPlace = useCallback(async (
    place: Place,
    isAuto: boolean,
    method: number,
    signal: AbortSignal,
  ) => {
    const timezone = await resolveTimezone(place.lat, place.lng, signal)
    if (signal.aborted) return
    save({
      lat: place.lat, lng: place.lng, city: place.city,
      timezone, method, isAuto, verifiedAt: Date.now(),
    })
  }, [save])

  const autoDetect = useCallback((method = location?.method ?? DEFAULT_METHOD) => {
    autoAttemptAt.current = Date.now()
    return run(async signal => {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Geolocation unavailable'))
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
      })
      if (signal.aborted) return
      const { latitude: lat, longitude: lng } = coords
      let city = 'Ваше местоположение'
      try {
        const data = await readJson(
          `${NOMINATIM}/reverse?format=json&lat=${lat}&lon=${lng}`, signal,
        )
        const address = data.address
        city = address?.city || address?.town || address?.village ||
          address?.municipality || address?.county || city
      } catch {
        // Coordinates can still be used when the name lookup fails.
      }
      if (signal.aborted) return
      await applyPlace({ lat, lng, city }, true, method, signal)
    }, 'Не удалось определить местоположение')
  }, [applyPlace, location?.method, run])

  useEffect(() => {
    const refresh = () => {
      if (request.current || document.visibilityState !== 'visible') return
      const now = Date.now()
      if (autoAttemptAt.current !== null && now - autoAttemptAt.current < AUTO_MAX_AGE) return
      if (!location || (location.isAuto && now - location.verifiedAt >= AUTO_MAX_AGE)) {
        void autoDetect()
      } else if (!location.isAuto && !location.verifiedAt) {
        autoAttemptAt.current = now
        void run(signal => applyPlace(location, false, location.method, signal),
          'Не удалось определить часовой пояс')
      }
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, AUTO_MAX_AGE)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      window.clearInterval(timer)
    }
  }, [applyPlace, autoDetect, location, run])

  const searchCity = (value: string) => {
    const query = value.trim()
    setPlaces([])
    if (!query) {
      setError('Город не указан')
      return
    }
    void run(async signal => {
      const results = await readJson(
        `${NOMINATIM}/search?format=json&addressdetails=1&featureType=settlement&limit=5&q=${encodeURIComponent(query)}`,
        signal,
      )
      if (!Array.isArray(results)) throw new Error('Invalid search result')
      const cities = results.flatMap(result => {
        const lat = Number(result.lat)
        const lng = Number(result.lon)
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || !result.display_name) return []
        return [{
          lat, lng,
          city: result.name || result.display_name.split(',')[0],
          label: result.display_name,
        }]
      })
      if (cities.length) setPlaces(cities)
      else setError('Город не найден')
    }, 'Ошибка при поиске города')
  }

  const selectPlace = (place: Place, method: number) =>
    run(signal => applyPlace(place, false, method, signal), 'Не удалось определить часовой пояс')

  const changeMethod = (method: number) => {
    if (location) save({ ...location, method })
  }

  return {
    location, error, loading, places, searchCity, autoDetect, selectPlace, changeMethod,
    clearSearch: () => { setPlaces([]); setError(null) },
  }
}
