import { useEffect, useState } from 'react'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import type { Weather } from '../utils/weather'
import { previewWeather } from 'shared/lib/previewTime'

const CACHE_KEY = 'weather-now'
const FRESH_FOR = 30 * 60 * 1000
/** Older than that it says nothing about the sky outside. */
const VALID_FOR = 3 * 60 * 60 * 1000

interface Saved { place: string; at: number; weather: Weather }

const isWeather = (weather?: Partial<Weather>): weather is Weather =>
  [weather?.temperature, weather?.code, weather?.wind].every(Number.isFinite)

function read(place: string): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Saved | null
    return saved?.place === place && Date.now() - saved.at < VALID_FOR && isWeather(saved.weather) ? saved : null
  } catch {
    return null
  }
}

async function load(place: string, signal: AbortSignal): Promise<Saved> {
  const [latitude, longitude] = place.split(',')
  const query = new URLSearchParams({
    latitude, longitude, current: 'temperature_2m,weather_code,wind_speed_10m', wind_speed_unit: 'ms',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal })
  if (!response.ok) throw new Error(`Weather: ${response.status}`)
  const { current } = await response.json()
  const weather = {
    // Adding zero turns -0 into 0.
    temperature: Math.round(current?.temperature_2m) + 0, code: current?.weather_code, wind: current?.wind_speed_10m,
  }
  if (!isWeather(weather)) throw new Error('Weather: wrong answer')
  const saved = { place, at: Date.now(), weather }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(saved))
  } catch {
    // It is shown all the same.
  }
  return saved
}

/** The weather outside now, or null: the page does well without it. */
export function useWeather(location: PrayerLocation | null): Weather | null {
  // Two digits are about a kilometre: enough for the weather, and not the very house.
  const place = location?.verifiedAt ? `${location.lat.toFixed(2)},${location.lng.toFixed(2)}` : null
  const [saved, setSaved] = useState(() => place ? read(place) : null)

  useEffect(() => {
    if (!place) return
    const abort = new AbortController()
    let loading = false
    const update = async () => {
      const last = read(place)
      setSaved(last)
      if (document.hidden || loading || (last && Date.now() - last.at < FRESH_FOR)) return
      loading = true
      try {
        const fresh = await load(place, abort.signal)
        if (!abort.signal.aborted) setSaved(fresh)
      } catch {
        // No internet: the next try is in five minutes.
      } finally {
        loading = false
      }
    }
    void update()
    const timer = window.setInterval(update, 5 * 60 * 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      abort.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [place])

  if (previewWeather) return previewWeather
  return saved && saved.place === place ? saved.weather : null
}
