import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import {
  LOCATION_STORAGE_KEY,
  setPrayerLocation,
} from 'app/store/slice/locationForm'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { recommendedMethod } from '../lib/methods'

const AUTO_MAX_AGE = 60 * 60 * 1000
const NOMINATIM = 'https://nominatim.openstreetmap.org'

interface Place {
  lat: number
  lng: number
  city: string
  label?: string
}

/** An error whose text is shown to the user as it is. */
class LocationError extends Error {}

// AbortSignal.any and AbortSignal.timeout are missing in browsers of phones a few years old.
async function readJson(url: string, signal: AbortSignal) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal.aborted) abort()
  signal.addEventListener('abort', abort)
  const timer = window.setTimeout(abort, 10000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error('Request failed')
    return await response.json()
  } finally {
    window.clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

const getPosition = () => new Promise<GeolocationPosition>((resolve, reject) => {
  if (!navigator.geolocation) {
    return reject(new LocationError('Браузер не умеет определять местоположение. Выберите город вручную'))
  }
  // Indoors the first fix can take long, and a place known a few minutes ago is good enough.
  navigator.geolocation.getCurrentPosition(resolve, ({ code }) => reject(new LocationError(code === 1
    ? 'Нет доступа к местоположению. Разрешите его в настройках браузера или выберите город вручную'
    : 'Телефон не смог определить местоположение. Включите геолокацию или выберите город вручную')),
  { timeout: 30000, maximumAge: 10 * 60 * 1000 })
})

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
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof LocationError ? reason.message : errorMessage)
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
    chosenMethod: number | undefined,
    signal: AbortSignal,
  ) => {
    const timezone = await resolveTimezone(place.lat, place.lng, signal).catch(reason => {
      // The phone is at this place, so its own time zone will do.
      const own = isAuto && Intl.DateTimeFormat().resolvedOptions().timeZone
      if (!own) throw reason
      return own
    })
    if (signal.aborted) return
    save({
      lat: place.lat, lng: place.lng, city: place.city,
      timezone, isAuto, verifiedAt: Date.now(),
      method: chosenMethod ?? recommendedMethod(timezone), methodChosen: chosenMethod !== undefined,
    })
  }, [save])

  const chosenMethod = location?.methodChosen ? location.method : undefined

  const autoDetect = useCallback((method = chosenMethod) => {
    autoAttemptAt.current = Date.now()
    return run(async signal => {
      const { coords } = await getPosition()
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
  }, [applyPlace, chosenMethod, run])

  useEffect(() => {
    const refresh = () => {
      if (request.current || document.visibilityState !== 'visible') return
      const now = Date.now()
      if (autoAttemptAt.current !== null && now - autoAttemptAt.current < AUTO_MAX_AGE) return
      if (!location || (location.isAuto && now - location.verifiedAt >= AUTO_MAX_AGE)) {
        void autoDetect()
      } else if (!location.isAuto && !location.verifiedAt) {
        autoAttemptAt.current = now
        void run(signal => applyPlace(location, false, chosenMethod, signal),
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
  }, [applyPlace, autoDetect, chosenMethod, location, run])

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

  const selectPlace = (place: Place, method = chosenMethod) =>
    run(signal => applyPlace(place, false, method, signal), 'Не удалось определить часовой пояс')

  const changeMethod = (method: number) => {
    if (location) save({ ...location, method, methodChosen: true })
  }

  return {
    location, error, loading, places, searchCity, autoDetect, selectPlace, changeMethod,
    clearSearch: () => { setPlaces([]); setError(null) },
  }
}
