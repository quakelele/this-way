import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { SceneState } from 'assets/3dtimes/scene'
import type { LightScene, LightState } from 'assets/3dtimes/light'
import sunrise from 'assets/3dtimes/sunrise.webp'
import morning from 'assets/3dtimes/morning.webp'
import forenoon from 'assets/3dtimes/forenoon.webp'
import day from 'assets/3dtimes/day.webp'
import afternoon from 'assets/3dtimes/afternoon.webp'
import evening from 'assets/3dtimes/evening.webp'
import dusk from 'assets/3dtimes/dusk.webp'
import twilight from 'assets/3dtimes/twilight.webp'
import night from 'assets/3dtimes/night.webp'
import softSunrise from 'assets/3dtimes/light/sunrise.webp'
import softMorning from 'assets/3dtimes/light/morning.webp'
import softForenoon from 'assets/3dtimes/light/forenoon.webp'
import softDay from 'assets/3dtimes/light/day.webp'
import softAfternoon from 'assets/3dtimes/light/afternoon.webp'
import softEvening from 'assets/3dtimes/light/evening.webp'
import softDusk from 'assets/3dtimes/light/dusk.webp'
import softTwilight from 'assets/3dtimes/light/twilight.webp'
import softNight from 'assets/3dtimes/light/night.webp'
import desk from 'assets/prayer-sky/desk.webp'
import type { SceneKind } from 'entities/PrayerTimes/hooks/useSceneChoice'
import type { ScheduledPrayer } from 'entities/PrayerTimes/utils/helpers'
import { timesOfScene } from 'entities/PrayerTimes/utils/sky'
import type { Sky } from 'entities/PrayerTimes/utils/sky'
import { crowdOfShow } from 'entities/PrayerTimes/utils/show'
import { useTranslation } from 'shared/hooks/useTranslation'
import { Precipitation } from '../PrayerSky/Precipitation'
import styles from './PrayerDesk.module.scss'

type View = Sky & Pick<SceneState, 'weather' | 'wind' | 'amount'>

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
  /** Which of the live scenes, or only a photo. */
  kind: SceneKind
  /** The lights between the minarets of the light scene. */
  word: string
  /** The light scene moves as the phone is tilted. */
  tilt?: boolean
  isPhone?: boolean
  /** Under the list on a phone: the reflection of the scene is drawn here. */
  floor?: RefObject<HTMLCanvasElement | null>
}

type LiveKind = Exclude<SceneKind, 'photo'>
type SkyFromTimes = (...args: Parameters<typeof import('assets/3dtimes/scene')['skyFromTimes']>) => Partial<LightState>

/** Both scenes take the same commands. */
interface Built { created: LightScene; skyFromTimes: SkyFromTimes }
interface Stage {
  canvas: HTMLCanvasElement
  isPhone: boolean
  kind: LiveKind
  room: (() => number) | null
  building: Promise<Built>
  built: Built | null
}

/** The one scene of the site. It outlives the page, so coming back to the prayers does not build it again. */
let kept: Stage | null = null

const dropScene = (stage = kept) => {
  if (!stage) return
  if (kept === stage) kept = null
  stage.canvas.remove()
  // The shaders cannot be thrown away halfway.
  stage.building.then(({ created }) => created.dispose()).catch(() => {})
}

const takeScene = (isPhone: boolean, kind: LiveKind, firstState: (skyFromTimes: SkyFromTimes) => Partial<LightState>) => {
  if (kept?.isPhone === isPhone && kept.kind === kind) return kept
  dropScene()
  const canvas = document.createElement('canvas')
  // The scene is heavy, so it is loaded only here.
  const build = async (): Promise<Built> => {
    const { createScene, skyFromTimes } = kind === 'light' ? await import('assets/3dtimes/light.js') : await import('assets/3dtimes/scene.js')
    const created: LightScene = createScene(canvas, isPhone ? () => stage.room?.() ?? canvas.clientHeight : undefined)
    created.set(firstState(skyFromTimes))
    await created.prepare()
    stage.built = { created, skyFromTimes }
    return stage.built
  }
  const stage: Stage = { canvas, isPhone, kind, room: null, building: Promise.resolve().then(build), built: null }
  // A phone short of memory may take the scene away while it waits.
  canvas.addEventListener('webglcontextlost', () => { if (!canvas.isConnected) dropScene(stage) })
  kept = stage
  return stage
}

/** How much of the scene is repeated above the list, so their edge is seen nowhere. In pixels. */
export const FLOOR_OVERLAP = 28

/** Under the list the scene goes on as its own reflection in the wet stone. It is tiny, so it costs almost nothing and is out of focus. */
const reflect = (scene: HTMLCanvasElement, floor: HTMLCanvasElement) => {
  const [width, height, room] = [scene.clientWidth, scene.clientHeight, floor.clientHeight]
  const ctx = floor.getContext('2d')
  if (!ctx || !width || !height || !room) return
  const scale = 96 / width
  const size = Math.round(room * scale)
  if (floor.width !== 96 || floor.height !== size) [floor.width, floor.height] = [96, size]
  const edge = FLOOR_OVERLAP * scale
  const dense = scene.height / height
  const under = room - FLOOR_OVERLAP
  const taken = Math.min(height, under)
  ctx.drawImage(scene, 0, (height - FLOOR_OVERLAP) * dense, scene.width, FLOOR_OVERLAP * dense, 0, 0, 96, edge)
  ctx.save()
  ctx.translate(0, size)
  ctx.scale(1, -1)
  ctx.drawImage(scene, 0, (height - taken) * dense, scene.width, taken * dense, 0, 0, 96, size - edge)
  ctx.restore()
}

/** The state of this very moment. */
const stateOf = ({ sky, schedule, place, isPolar, people, show, word, tilt = false }: Omit<MosqueViewProps, 'kind'>, skyFromTimes: SkyFromTimes) => {
  const date = new Date()
  const day = timesOfScene(schedule, date.getTime())
  return {
    crowd: 0,
    ...sky,
    ...(day && skyFromTimes(day.now, day.times, date, place)),
    ...(isPolar && sky && { phi: sky.phi }),
    people,
    word,
    tilt,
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
/** The same for the light scene: out of focus and tiny, for its frame depends on the screen. */
const SOFT_POSTERS: [number, string][] = [
  [-1, softNight], [-0.45, softTwilight], [0.03, softSunrise], [0.15, softMorning], [0.32, softForenoon], [0.5, softDay],
  [0.68, softAfternoon], [0.84, softEvening], [0.97, softDusk], [1.45, softTwilight], [2, softNight],
]
const posterOf = ({ phi }: Sky, posters: [number, string][]) => posters.reduce((best, poster) =>
  Math.abs(poster[0] - phi) < Math.abs(best[0] - phi) ? poster : best)[1]

/** The mosque under the sky of this moment. Until it starts, or where it cannot, there is a picture. Turned off on a computer, it is a photo. */
export const MosqueView = (props: MosqueViewProps) => {
  const { sky, schedule, place, isPolar, people, show, kind, word, tilt, isPhone = false, floor } = props
  const live = kind !== 'photo'
  const { t } = useTranslation()
  const holder = useRef<HTMLDivElement>(null)
  const scene = useRef<LightScene | null>(null)
  const latest = useRef<Omit<MosqueViewProps, 'kind'>>(props)
  const update = useRef<(() => void) | null>(null)
  // A waiting scene does not appear slowly once more.
  const [ready, setReady] = useState(() => live && !!kept?.built && kept.isPhone === isPhone && kept.kind === kind)
  const [failed, setFailed] = useState(false)
  const hasSky = !!sky

  // Before the paint: a scene that has been waiting is there at once, without its picture.
  useLayoutEffect(() => {
    const box = holder.current
    if (kind === 'photo') dropScene()
    if (!hasSky || !box || kind === 'photo') return
    setFailed(false)
    let gone = false
    let timer = 0
    let isSeen = true
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const move = () => still.matches || !isSeen ? scene.current?.stop() : scene.current?.start()

    // Scrolled away, it does not use the battery.
    const sight = new IntersectionObserver(([entry]) => {
      isSeen = entry.isIntersecting
      move()
    })
    sight.observe(box)

    const stage = takeScene(isPhone, kind, skyFromTimes => stateOf(latest.current, skyFromTimes))
    // On a phone the mosque stands right above the list.
    stage.room = isPhone ? () => box.parentElement!.clientHeight : null
    box.append(stage.canvas)
    setReady(!!stage.built)

    const show = ({ created, skyFromTimes }: Built) => {
      const apply = () => created.set(stateOf(latest.current, skyFromTimes))
      scene.current = created
      update.current = apply
      const ground = floor?.current
      let turn = 0
      created.onFrame(ground ? () => { if (turn++ % 2 === 0) reflect(stage.canvas, ground) } : null)
      apply()
      created.snap()
      created.fit()
      created.frame(0)
      move()
      still.addEventListener('change', move)
      // People come and go smoothly, not once a minute.
      timer = window.setInterval(apply, 250)
      setReady(true)
    }
    if (stage.built) show(stage.built)
    else stage.building.then(built => { if (!gone) show(built) }).catch(() => {
      // No WebGL or no internet: the picture stays.
      dropScene(stage)
      if (!gone) setFailed(true)
    })

    return () => {
      gone = true
      sight.disconnect()
      window.clearInterval(timer)
      still.removeEventListener('change', move)
      // It stands still and waits: building it again takes seconds.
      scene.current?.stop()
      scene.current?.onFrame(null)
      scene.current = null
      update.current = null
      stage.canvas.remove()
    }
  }, [hasSky, kind, isPhone, floor])

  useEffect(() => {
    latest.current = { sky, schedule, place, isPolar, people, show, word, tilt }
    if (!sky || !scene.current) return
    update.current?.()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene.current.snap()
      scene.current.frame(0)
    }
  }, [sky, schedule, place, isPolar, people, show, word, tilt])

  return (
    <div ref={holder} className={styles.view} data-ready={ready} data-phone={isPhone || undefined}
      data-loading={(live && !ready && !failed) || undefined} role="img"
      aria-label={t('Мечеть на площади, небо меняется по времени молитв')}
      style={sky ? { backgroundImage: `url(${live || isPhone ? posterOf(sky, kind === 'light' && !failed ? SOFT_POSTERS : POSTERS) : desk})` } : undefined}>
      {!live && (sky?.weather === 'rain' || sky?.weather === 'snow') && <Precipitation kind={sky.weather} wind={sky.wind} amount={sky.amount} />}
    </div>
  )
}
