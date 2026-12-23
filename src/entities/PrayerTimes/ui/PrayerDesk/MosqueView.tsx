import { useEffect, useRef, useState } from 'react'
import type { MosqueScene, SceneState } from 'assets/3dtimes/scene'
import sunrise from 'assets/3dtimes/sunrise.webp'
import morning from 'assets/3dtimes/morning.webp'
import forenoon from 'assets/3dtimes/forenoon.webp'
import day from 'assets/3dtimes/day.webp'
import afternoon from 'assets/3dtimes/afternoon.webp'
import evening from 'assets/3dtimes/evening.webp'
import dusk from 'assets/3dtimes/dusk.webp'
import twilight from 'assets/3dtimes/twilight.webp'
import night from 'assets/3dtimes/night.webp'
import type { ScheduledPrayer } from 'entities/PrayerTimes/utils/helpers'
import { timesOfScene } from 'entities/PrayerTimes/utils/sky'
import type { Sky } from 'entities/PrayerTimes/utils/sky'
import { crowdOfShow } from 'entities/PrayerTimes/utils/show'
import { useTranslation } from 'shared/hooks/useTranslation'
import { Precipitation } from '../PrayerSky/Precipitation'
import styles from './PrayerDesk.module.scss'

type View = Sky & Pick<SceneState, 'weather' | 'wind'>

interface MosqueViewProps {
  /** Null while the times are on their way: the scene waits for them. */
  sky: View | null
  schedule: ScheduledPrayer[]
  /** The chosen city: the moon is where it is seen from there. */
  place: { lat: number; lng: number } | null
  /** Beyond the polar circle the sky does not follow the prayers. */
  isPolar: boolean
  /** Whether people come to the square for the prayer. */
  people: boolean
  /** When the show of the prayer began, by performance.now(); null when there is none. */
  show: number | null
  /** The live scene, or only a picture of it. */
  live: boolean
  isPhone?: boolean
}

type SceneModule = typeof import('assets/3dtimes/scene')

/** The state of this very moment. */
const stateOf = ({ sky, schedule, place, isPolar, people, show }: Omit<MosqueViewProps, 'live'>, skyFromTimes: SceneModule['skyFromTimes']) => {
  const date = new Date()
  const day = timesOfScene(schedule, date.getTime())
  return {
    crowd: 0,
    ...sky,
    ...(day && skyFromTimes(day.now, day.times, date, place)),
    ...(isPolar && sky && { phi: sky.phi }),
    people,
    ...(show !== null && { crowd: crowdOfShow((performance.now() - show) / 1000), weather: 'clear' as const, people: true }),
  }
}

/**
 * Frames of the scene and the skies they were taken under. They have no sun, moon or birds:
 * those would jump to another place when the scene takes over.
 */
const POSTERS: [number, string][] = [
  [-1, night], [-0.45, twilight], [0.03, sunrise], [0.15, morning], [0.32, forenoon], [0.5, day],
  [0.68, afternoon], [0.84, evening], [0.97, dusk], [1.45, twilight], [2, night],
]
const posterOf = ({ phi }: Sky) => POSTERS.reduce((best, poster) =>
  Math.abs(poster[0] - phi) < Math.abs(best[0] - phi) ? poster : best)[1]

/** The mosque under the sky of this moment. Until it starts, or where it cannot, there is a picture. */
export const MosqueView = (props: MosqueViewProps) => {
  const { sky, schedule, place, isPolar, people, show, live, isPhone = false } = props
  const { t } = useTranslation()
  const holder = useRef<HTMLDivElement>(null)
  const scene = useRef<MosqueScene | null>(null)
  const latest = useRef<Omit<MosqueViewProps, 'live'>>(props)
  const update = useRef<(() => void) | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const hasSky = !!sky

  useEffect(() => {
    const box = holder.current
    if (!hasSky || !box || !live) return
    setFailed(false)
    let gone = false
    let dispose: (() => void) | undefined
    let timer = 0
    let isSeen = true
    const canvas = document.createElement('canvas')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const move = () => still.matches || !isSeen ? scene.current?.stop() : scene.current?.start()

    // Scrolled away, it does not use the battery.
    const sight = new IntersectionObserver(([entry]) => {
      isSeen = entry.isIntersecting
      move()
    })
    sight.observe(box)

    // The scene is heavy, so it is loaded only here.
    import('assets/3dtimes/scene.js').then(async ({ createScene, skyFromTimes }) => {
      if (gone) return
      box.append(canvas)
      const created = createScene(canvas, isPhone)
      const apply = () => created.set(stateOf(latest.current, skyFromTimes))
      apply()
      const preparing = created.prepare()
      // The shaders cannot be thrown away halfway.
      dispose = () => void preparing.catch(() => {}).then(created.dispose)
      await preparing
      if (gone) return
      scene.current = created
      update.current = apply
      apply()
      created.frame(0)
      move()
      still.addEventListener('change', move)
      // People come and go smoothly, not once a minute.
      timer = window.setInterval(apply, 250)
      setReady(true)
    }).catch(() => {
      // No WebGL or no internet: the picture stays.
      if (gone) return
      canvas.remove()
      setFailed(true)
    })

    return () => {
      gone = true
      sight.disconnect()
      window.clearInterval(timer)
      still.removeEventListener('change', move)
      dispose?.()
      scene.current = null
      update.current = null
      canvas.remove()
      setReady(false)
    }
  }, [hasSky, live, isPhone])

  useEffect(() => {
    latest.current = { sky, schedule, place, isPolar, people, show }
    if (!sky || !scene.current) return
    update.current?.()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene.current.snap()
      scene.current.frame(0)
    }
  }, [sky, schedule, place, isPolar, people, show])

  return (
    <div ref={holder} className={styles.view} data-ready={ready} data-phone={isPhone || undefined}
      data-loading={(live && !ready && !failed) || undefined} role="img"
      aria-label={t('Мечеть на площади, небо меняется по времени молитв')}
      style={sky ? { backgroundImage: `url(${posterOf(sky)})` } : undefined}>
      {!live && (sky?.weather === 'rain' || sky?.weather === 'snow') && <Precipitation kind={sky.weather} wind={sky.wind} />}
    </div>
  )
}
