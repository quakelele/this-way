interface Point {
  lat: number
  lng: number
}

/** The name of a place whose real name was not found. It is translated when shown. */
export const UNKNOWN_CITY = 'Ваше местоположение'

/** About a kilometre: enough for the prayers, and the exact address goes nowhere. */
export const roundPoint = ({ lat, lng }: Point): Point => ({
  lat: Math.round(lat * 100) / 100,
  lng: Math.round(lng * 100) / 100,
})

export const distanceKm = (a: Point, b: Point) => {
  const radians = Math.PI / 180
  const x = (b.lng - a.lng) * radians * Math.cos((a.lat + b.lat) / 2 * radians)
  const y = (b.lat - a.lat) * radians
  return Math.hypot(x, y) * 6371
}

export const isInBaku = ({ lat, lng }: Point) => lat > 40.28 && lat < 40.56 && lng > 49.7 && lng < 50.25

/** Some districts of Baku are marked as cities on the map. */
export const cityName = (name: string, point: Point) => {
  if (!isInBaku(point)) return name
  if (/район/i.test(name)) return 'Баку'
  if (/rayon/i.test(name)) return 'Bakı'
  return /district/i.test(name) ? 'Baku' : name
}

/**
 * The city shown until the real place is known. Only for time zones so small that
 * the prayers are nearly the same in all of them: Moscow time will not do.
 */
const CITIES: Record<string, Point & { city: string }> = {
  'Asia/Baku': { lat: 40.38, lng: 49.89, city: 'Баку' },
}

export const guessPlace = () => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const place = CITIES[timezone]
  return place ? { ...place, timezone } : null
}
