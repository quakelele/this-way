import type { SceneState } from 'assets/3dtimes/scene'

export interface Weather {
  /** Celsius, whole degrees. */
  temperature: number
  /** The code of the World Meteorological Organization. */
  code: number
  /** Metres per second. */
  wind: number
}

/** Each kind of weather begins with this code and lasts till the next one. */
const KINDS: [number, string, SceneState['weather']][] = [
  [0, 'ясно', 'clear'],
  [2, 'малооблачно', 'clear'],
  [3, 'пасмурно', 'clouds'],
  [45, 'туман', 'clouds'],
  [51, 'морось', 'rain'],
  [61, 'дождь', 'rain'],
  [71, 'снег', 'snow'],
  [80, 'ливень', 'rain'],
  [85, 'снег', 'snow'],
  [95, 'гроза', 'rain'],
]
const kindOf = (code: number) => KINDS.filter(([from]) => from <= code).pop() ?? KINDS[0]

export const weatherName = (code: number) => kindOf(code)[1]

/** How strong the rain or the snow is, 0 to 1. A light one can still be seen well, and a strong one is dense. */
const AMOUNTS: Record<number, number> = {
  51: 0.32, 53: 0.38, 55: 0.44, 56: 0.34, 57: 0.44,
  61: 0.48, 63: 0.72, 65: 1, 66: 0.48, 67: 0.9,
  71: 0.42, 73: 0.7, 75: 1, 77: 0.36,
  80: 0.52, 81: 0.75, 82: 1, 85: 0.5, 86: 1, 95: 0.8, 96: 0.9, 99: 1,
}

/** Without the weather the sky is clear, with a light wind. */
export const sceneWeather = (weather: Weather | null): Pick<SceneState, 'weather' | 'wind' | 'amount'> => ({
  weather: weather ? kindOf(weather.code)[2] : 'clear',
  wind: weather ? Math.min(20, weather.wind) : 5,
  amount: weather ? AMOUNTS[weather.code] ?? 0.62 : 0,
})
