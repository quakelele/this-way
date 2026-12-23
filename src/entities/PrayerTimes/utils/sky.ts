import type { SceneState, SceneTimes } from 'assets/3dtimes/scene'
import type { ScheduledPrayer } from './helpers'

export type Sky = Pick<SceneState, 'phi'>

/** Where the sky is when each of these begins. */
const PHASES: Record<string, number> = { Fajr: -1, Sunrise: 0, Maghrib: 1, Isha: 2 }

const share = (now: number, from: number, to: number) => to > from ? Math.min(1, Math.max(0, (now - from) / (to - from))) : 0

/** The place of the sun in the sky. The schedule holds the days around as well. */
export function skyAt(schedule: ScheduledPrayer[], now: number, polar?: 'day' | 'night'): Sky {
  if (polar) return { phi: polar === 'day' ? 0.86 : 1.3 }

  const events = schedule.filter(({ key }) => key in PHASES)
  const next = events.findIndex(({ timestamp }) => timestamp > now)
  if (next < 1) {
    // Without a schedule the clock of the device is enough for a picture.
    const hour = new Date(now).getHours() + new Date(now).getMinutes() / 60
    return { phi: hour >= 6 && hour < 18 ? (hour - 6) / 12 : 2 }
  }

  const from = events[next - 1]
  // After Isha the sky stays dark until Fajr.
  return { phi: from.key === 'Isha' ? 2 : PHASES[from.key] + share(now, from.timestamp, events[next].timestamp) }
}

const MINUTE = 60000
/** People come to the square a little before the prayer. */
const EARLY = 10 * MINUTE

/**
 * What the scene asks for: the prayers from one Fajr to the next, in minutes from that Fajr. Not from midnight:
 * Isha may be after it, and then the day of the scene would break in two.
 */
export function timesOfScene(schedule: ScheduledPrayer[], now: number): { now: number; times: SceneTimes } | null {
  const fajrs = schedule.filter(({ key }) => key === 'Fajr').map(({ timestamp }) => timestamp)
  const start = fajrs.filter(timestamp => timestamp - EARLY <= now).pop()
  if (start === undefined) return null
  const end = fajrs.find(timestamp => timestamp > start) ?? Infinity
  const at = (key: string) => {
    const prayer = schedule.find(item => item.key === key && item.timestamp >= start && item.timestamp < end)
    return prayer ? (prayer.timestamp - start) / MINUTE : NaN
  }
  const times = {
    fajr: 0, sunrise: at('Sunrise'), zuhr: at('Dhuhr'), asr: at('Asr'), maghrib: at('Maghrib'), isha: at('Isha'),
  }
  return Object.values(times).every(Number.isFinite) ? { now: (now - start) / MINUTE, times } : null
}

/** Beyond the polar circle the summer is light and the winter is dark. `month` is from 0. */
export const polarSky = (latitude: number, month: number) => (month > 2 && month < 9) === latitude > 0 ? 'day' : 'night'

export type TimeOfSky = 'day' | 'dusk' | 'night'

/** For a drawn picture three skies are enough. The dusk is both in the morning and in the evening. */
export const timeOfSky = ({ phi }: Sky): TimeOfSky =>
  phi < -0.5 || phi > 1.5 ? 'night' : phi > 0.05 && phi < 0.94 ? 'day' : 'dusk'
