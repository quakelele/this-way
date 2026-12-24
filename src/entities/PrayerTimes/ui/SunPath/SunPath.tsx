import type { CSSProperties } from 'react'
import type { ScheduledPrayer } from 'entities/PrayerTimes/utils/helpers'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './SunPath.module.scss'

interface SunPathProps {
  /** With the days around, as the night begins on one day and ends on the next. */
  schedule: ScheduledPrayer[]
  now: number
}

const [LEFT, WIDTH, GROUND, HEIGHT] = [14, 312, 92, 70]
const pointAt = (share: number) => [LEFT + WIDTH * share, GROUND - HEIGHT * 4 * share * (1 - share)]
const line = (from: number, to: number) => Array.from({ length: 41 }, (_, i) =>
  pointAt(from + (to - from) * i / 40).map(value => value.toFixed(1)).join(' ')).join(' L')

/** Thin at both ends and full in the middle, like a river from the spring to the mouth. */
const swell = (share: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, share))) ** 0.7

/** A part of the one beam from end to end: a shape, as a line cannot change its width. */
const beam = (from: number, to: number, width: number) => {
  const sides = Array.from({ length: 61 }, (_, i) => {
    const share = from + (to - from) * i / 60
    const [x, y] = pointAt(share)
    const slope = -HEIGHT * 4 * (1 - 2 * share) / WIDTH
    const half = (0.12 + 0.88 * swell(share)) * width / 2 / Math.hypot(1, slope)
    return [[x - slope * half, y + half], [x + slope * half, y - half]]
  })
  const points = [...sides.map(([low]) => low), ...sides.reverse().map(([, high]) => high)]
  return `M${points.map(point => point.map(value => value.toFixed(2)).join(' ')).join(' L')}Z`
}

/** The running light has a thin tail and a thick head: strokes one over another, the thicker the shorter. */
const SPARK = Array.from({ length: 10 }, (_, i) => ({ width: 0.5 * (i + 1), length: 28 * (1 - i / 10) ** 1.2 }))

const crescent = (x: number, y: number) =>
  `M${x + 1} ${y - 7.4} A7.5 7.5 0 1 0 ${x + 7.4} ${y + 1} A6.2 6.2 0 1 1 ${x + 1} ${y - 7.4}Z`

const EDGE = 30
const land = (crest: string) => `M${-EDGE} 126 ${crest} V126Z`
const FAR = land(`V80 C0 70 34 69 74 78 S146 86 190 76 S262 66 306 76 S350 82 ${340 + EDGE} 77`)
const NEAR = land(`V90 C20 82 62 86 104 90 S190 84 236 89 S310 94 ${340 + EDGE} 86`)

/** The way of the sun from Fajr to Isha, and of the moon through the night. The dots are the prayers. */
export const SunPath = ({ schedule, now }: SunPathProps) => {
  const { t } = useTranslation()
  const edges = schedule.flatMap(({ key }, index) => key === 'Fajr' || key === 'Isha' ? [index] : [])
  const edge = edges.findIndex(index => schedule[index].timestamp > now)
  if (edge < 1) return null
  const [start, end] = [edges[edge - 1], edges[edge]]

  const [from, to] = [schedule[start], schedule[end]]
  const isNight = from.key === 'Isha'
  const shareOf = (time: number) => (time - from.timestamp) / (to.timestamp - from.timestamp)
  const passed = shareOf(now)
  const [x, y] = pointAt(passed)

  return (
    <div key={from.key} className={styles.path} data-night={isNight || undefined}>
      <svg viewBox="0 0 340 104" aria-hidden="true">
        <defs>
          <linearGradient id="sun-way" gradientUnits="userSpaceOnUse" x1={LEFT} x2={LEFT + WIDTH}>
            <stop offset="0" className={styles.dawn} />
            <stop offset="0.5" className={styles.noon} />
            <stop offset="1" className={styles.dusk} />
          </linearGradient>
          {[['far', styles.far], ['near', styles.near]].map(([id, color]) => (
            <linearGradient key={id} id={`sun-${id}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="80" y2="122">
              <stop offset="0" className={color} />
              <stop offset="0.3" className={color} />
              <stop offset="1" className={color} stopOpacity="0" />
            </linearGradient>
          ))}
          <radialGradient id="sun-flare">
            <stop offset="0" className={styles.hotStop} />
            <stop offset="0.22" className={styles.glow} stopOpacity="0.95" />
            <stop offset="0.5" className={styles.glow} stopOpacity="0.4" />
            <stop offset="1" className={styles.glow} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sun-halo">
            <stop offset="0.25" className={styles.glow} stopOpacity="0.6" />
            <stop offset="0.55" className={styles.glow} stopOpacity="0.2" />
            <stop offset="1" className={styles.glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <path data-hills className={styles.land} d={FAR} fill="url(#sun-far)" />
        <path data-hills className={styles.land} d={NEAR} fill="url(#sun-near)" />
        <g className={styles.ahead}>
          <path d={beam(passed, 1, 4.4)} fill="url(#sun-way)" />
          <path className={styles.core} d={beam(passed, 1, 1.7)} />
        </g>
        {/* A tube of neon: the wide glow, the near glow, the glass and the hot middle. */}
        <g fill="url(#sun-way)">
          <path className={styles.aura} d={beam(0, passed, 11)} />
          <path className={styles.bloom} d={beam(0, passed, 6.5)} />
          <path d={beam(0, passed, 4.4)} />
        </g>
        <path className={styles.core} d={beam(0, passed, 1.7)} />
        <g className={styles.spark}>
          {SPARK.map(({ width, length }) => (
            <path key={width} d={`M${line(0, passed)}`} pathLength="100" strokeWidth={width}
              style={{ '--length': `${length}px` } as CSSProperties} />
          ))}
        </g>
        {schedule.slice(start, end + 1).map(({ key, timestamp }) => {
          const share = shareOf(timestamp)
          const [cx, cy] = pointAt(share)
          const size = 2.2 + 1.9 * swell(share)
          return timestamp > now ? <circle key={key} className={styles.dot} cx={cx} cy={cy} r={size} /> : (
            <g key={key}>
              <circle cx={cx} cy={cy} r={size * 2.6} fill="url(#sun-halo)" />
              <circle className={styles.done} cx={cx} cy={cy} r={size} />
              <circle className={styles.core} cx={cx} cy={cy} r={size * 0.5} />
            </g>
          )
        })}
        <circle cx={x} cy={y} r="24" fill="url(#sun-halo)" />
        <circle className={styles.flare} cx={x} cy={y} r="40" fill="url(#sun-flare)" />
        {isNight ? <path className={styles.light} d={crescent(x, y)} /> : (
          <>
            <circle className={styles.light} cx={x} cy={y} r="7.5" />
            <circle className={styles.core} cx={x} cy={y} r="4.2" opacity="0.75" />
          </>
        )}
        {/* The light itself turns white-hot, and the moon keeps its shape. */}
        {isNight ? <path className={styles.hot} d={crescent(x, y)} /> : <circle className={styles.hot} cx={x} cy={y} r="8" />}
      </svg>
      <div className={styles.labels}>
        <span>{t(from.prayer)} <time>{from.time}</time></span>
        <span>{t(to.prayer)} <time>{to.time}</time></span>
      </div>
    </div>
  )
}
