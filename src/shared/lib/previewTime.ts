/**
 * Only on the computer of the developer, not a part of the published site:
 * `/prayer?at=18:50` shows the site as it is at that time of today in the chosen city.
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

export {}
