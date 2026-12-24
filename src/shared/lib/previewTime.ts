/**
 * Only on the computer of the developer, not a part of the published site:
 * `/prayer?at=18:50` shows the site as it is at that time of today in the chosen city.
 * `/prayer?weather=75&wind=14` shows a weather by its code: 61, 63, 65 is rain, 71, 73, 75 is snow, light to strong.
 */
const params = new URLSearchParams(import.meta.env.DEV ? window.location.search : '')
const at = /^(\d{1,2}):(\d{2})$/.exec(params.get('at') ?? '')

const zoneOfCity = (): string | undefined => {
  try {
    return JSON.parse(localStorage.getItem('prayer_location') ?? 'null')?.timezone
  } catch {
    return undefined
  }
}

if (at) {
  const RealDate = Date
  const [hours, minutes] = new RealDate().toLocaleTimeString('en-GB', { timeZone: zoneOfCity() }).split(':').map(Number)
  const shift = ((Number(at[1]) - hours) * 60 + Number(at[2]) - minutes) * 60000
  window.Date = new Proxy(RealDate, {
    construct: (target, args) => args.length ? Reflect.construct(target, args) : new target(target.now() + shift),
    get: (target, key) => key === 'now' ? () => target.now() + shift : Reflect.get(target, key),
  })
}

const [code, wind] = [params.get('weather'), params.get('wind')]
export const previewWeather = code === null && wind === null ? null
  : { temperature: Number(code) >= 71 && Number(code) <= 86 ? -2 : 6, code: Number(code ?? 0), wind: Number(wind ?? 4) }
