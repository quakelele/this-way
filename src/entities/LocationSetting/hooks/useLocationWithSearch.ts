import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import {
  LOCATION_STORAGE_KEY,
  setPrayerLocation,
} from 'app/store/slice/locationForm'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { recommendedMethod } from '../lib/methods'
import { UNKNOWN_CITY, cityName, distanceKm, isInBaku, roundPoint } from '../lib/places'

const AUTO_MAX_AGE = 60 * 60 * 1000
const DAY = 24 * AUTO_MAX_AGE
/** The prayers of places closer than this differ by seconds. */
const SAME_PLACE_KM = 5
const NOMINATIM = 'https://nominatim.openstreetmap.org'

interface Place {
  lat: number
  lng: number
  city: string
  label?: string
  timezone?: string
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

/** Safari forgets the permission, and then every check of the place would be a question to the user. */
async function geolocationPermission() {
  try {
    return await navigator.permissions.query({ name: 'geolocation' })
  } catch {
    return null
  }
}

type Task = 'detect' | 'search' | 'save'

async function resolveTimezone(lat: number, lng: number, signal: AbortSignal): Promise<string> {
  const url = new URL('https://api.aladhan.com/v1/timings')
  url.search = new URLSearchParams({ latitude: String(lat), longitude: String(lng) }).toString()
  const result = await readJson(url.href, signal)
  const timezone = result?.data?.meta?.timezone
  if (typeof timezone !== 'string' || !timezone) throw new Error('Timezone missing')
  new Intl.DateTimeFormat('en', { timeZone: timezone })
  return timezone
}

async function findCities(query: string, language: string, signal: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ name: query, count: '10', language })
  const { results } = await readJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal)
  if (!Array.isArray(results)) return []
  return results
    // Airports and mountains are there as well.
    .filter(({ feature_code: kind }) => typeof kind === 'string' && kind.startsWith('PPL')).slice(0, 5)
    .map(({ latitude, longitude, name, admin1, country, timezone }) => ({
      lat: latitude, lng: longitude, city: name, timezone,
      label: [...new Set([name, admin1, country])].filter(Boolean).join(', '),
    }))
}

async function findOnMap(query: string, language: string, signal: AbortSignal): Promise<Place[]> {
  const results = await readJson(
    `${NOMINATIM}/search?format=json&addressdetails=1&featureType=settlement&limit=5&accept-language=${language}&q=${encodeURIComponent(query)}`,
    signal,
  )
  if (!Array.isArray(results)) throw new Error('Invalid search result')
  return results.flatMap(result => {
    const lat = Number(result.lat)
    const lng = Number(result.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !result.display_name) return []
    return [{ lat, lng, city: result.name || result.display_name.split(',')[0], label: result.display_name }]
  })
}

export function useLocationWithSearch() {
  const dispatch = useDispatch()
  const location = useSelector((state: RootState) => state.locationForm.location)
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const [task, setTask] = useState<Task | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [places, setPlaces] = useState<Place[]>([])
  const request = useRef<AbortController | null>(null)
  const autoAttemptAt = useRef<number | null>(null)
  const hasFailed = useRef(false)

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
    kind: Task,
    operation: (signal: AbortSignal) => Promise<void>,
    errorMessage: string,
  ) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setTask(kind)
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
        setTask(null)
      }
    }
  }, [])

  const chosenMethod = location?.methodChosen ? location.method : undefined
  const hanafiAsr = !!location?.hanafiAsr

  const applyPlace = useCallback(async (
    { city, timezone: known, ...point }: Place,
    isAuto: boolean,
    chosenMethod: number | undefined,
    signal: AbortSignal,
  ) => {
    const { lat, lng } = roundPoint(point)
    const timezone = known ?? await resolveTimezone(lat, lng, signal).catch(reason => {
      // The phone is at this place, so its own time zone will do.
      const own = isAuto && Intl.DateTimeFormat().resolvedOptions().timeZone
      if (!own) throw reason
      return own
    })
    if (signal.aborted) return
    save({
      lat, lng, city, timezone, isAuto, isGuess: false, hanafiAsr, verifiedAt: Date.now(),
      method: chosenMethod ?? recommendedMethod(timezone), methodChosen: chosenMethod !== undefined,
    })
  }, [hanafiAsr, save])


  const autoDetect = useCallback(async (method = chosenMethod, isBackground = false) => {
    autoAttemptAt.current = Date.now()
    hasFailed.current = false
    const isFound = await run('detect', async signal => {
      const { coords } = await getPosition()
      if (signal.aborted) return
      const { lat, lng } = roundPoint({ lat: coords.latitude, lng: coords.longitude })
      // Still there: the timetable saved for this place stays good, without the internet too.
      if (isBackground && location?.isAuto && !location.isGuess && location.verifiedAt && location.city !== UNKNOWN_CITY &&
          distanceKm(location, { lat, lng }) < SAME_PLACE_KM) {
        save({ ...location, verifiedAt: Date.now() })
        return
      }
      let city = UNKNOWN_CITY
      try {
        const data = await readJson(
          `${NOMINATIM}/reverse?format=json&accept-language=${localLanguage}&lat=${lat}&lon=${lng}`, signal,
        )
        const address = data.address
        city = cityName(address?.city || address?.town || address?.village ||
          address?.municipality || address?.county || city, { lat, lng })
      } catch {
        // The service of names may refuse. The coordinates are still good, and some names are known without it.
        if (location && !location.isGuess && location.city !== UNKNOWN_CITY && distanceKm(location, { lat, lng }) < SAME_PLACE_KM) {
          city = location.city
        } else if (isInBaku({ lat, lng })) {
          city = localLanguage === 'az' ? 'Bakı' : 'Баку'
        }
      }
      if (signal.aborted) return
      await applyPlace({ lat, lng, city }, true, method, signal)
    }, 'Не удалось определить местоположение')
    hasFailed.current = !isFound
    return isFound
  }, [applyPlace, chosenMethod, localLanguage, location, run, save])

  useEffect(() => {
    let active = true
    const refresh = async () => {
      if (request.current || document.visibilityState !== 'visible') return
      const now = Date.now()
      if (autoAttemptAt.current !== null && now - autoAttemptAt.current < AUTO_MAX_AGE) {
        // The user has just turned the location on and come back. Without the permission it would be a question again.
        if (!hasFailed.current || (await geolocationPermission())?.state !== 'granted') return
        if (!active || request.current) return
      }
      if (!location || location.isGuess) {
        void autoDetect(undefined, true)
      } else if (location.isAuto) {
        const age = now - location.verifiedAt
        if (age < AUTO_MAX_AGE) return
        const permission = (await geolocationPermission())?.state ?? 'granted'
        if (!active || request.current || permission === 'denied' || (permission === 'prompt' && age < DAY)) return
        void autoDetect(undefined, true)
      } else if (!location.verifiedAt) {
        autoAttemptAt.current = now
        void run('save', signal => applyPlace({ lat: location.lat, lng: location.lng, city: location.city }, false, chosenMethod, signal),
          'Не удалось определить часовой пояс')
      }
    }
    void refresh()
    // Allowed later, in the settings of the browser: the place is found at once.
    let permission: PermissionStatus | null = null
    const allowed = () => {
      if (permission?.state !== 'granted') return
      autoAttemptAt.current = null
      void refresh()
    }
    void geolocationPermission().then(status => {
      if (!active) return
      permission = status
      status?.addEventListener?.('change', allowed)
    })
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, AUTO_MAX_AGE)
    return () => {
      active = false
      permission?.removeEventListener?.('change', allowed)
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
    void run('search', async signal => {
      // The first one knows the usual cities and their time zones; small villages are looked for on the map.
      const known = await findCities(query, localLanguage, signal).catch(() => null)
      if (signal.aborted) return
      const cities = known?.length ? known : await findOnMap(query, localLanguage, signal).catch(reason => {
        // The first one did answer: there is no such city.
        if (known) return known
        throw reason
      })
      if (signal.aborted) return
      if (cities.length) setPlaces(cities)
      else setError('Город не найден')
    }, 'Ошибка при поиске города')
  }

  const selectPlace = (place: Place, method = chosenMethod) =>
    run('save', signal => applyPlace(place, false, method, signal), 'Не удалось определить часовой пояс')

  const changeCalculation = (method: number, hanafiAsr: boolean) => {
    if (location) save({ ...location, method, hanafiAsr, methodChosen: location.methodChosen || method !== location.method })
  }

  return {
    location, error, places, searchCity, autoDetect, selectPlace, changeCalculation,
    loading: task !== null,
    /** The city can be typed while the browser waits for the permission or for the satellites. */
    busy: task !== null && task !== 'detect',
    clearSearch: () => { setPlaces([]); setError(null) },
  }
}
