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
  [2, 'переменная облачность', 'clear'],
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

/** Without the weather the sky is clear, with a light wind. */
export const sceneWeather = (weather: Weather | null): Pick<SceneState, 'weather' | 'wind'> => ({
  weather: weather ? kindOf(weather.code)[2] : 'clear',
  wind: weather ? Math.min(20, weather.wind) : 5,
})
