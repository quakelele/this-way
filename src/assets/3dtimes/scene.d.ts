export interface SceneState {
  /** The sky: -1 Fajr, 0 sunrise, 1 Maghrib, 2 Isha. */
  phi: number
  /** From left to right, -1 to 1. */
  moonX: number
  /** How high the moon is in radians, below 0 it is not up. */
  moonAlt: number
  /** 0 is the new moon, 0.5 the full one. */
  phase: number
  weather: 'clear' | 'clouds' | 'rain' | 'snow'
  /** Metres per second, 0 to 20. */
  wind: number
  /** How strong the rain or the snow is, 0 to 1. */
  amount: number
  /** 0 is the sky in the colours of the site, 1 as in life. */
  blue: number
  /** How full the square is, 0 to 1. */
  crowd: number
  /** False takes the people and their mats off the square. */
  people: boolean
}

/** Minutes from any one moment, the same for all of them. */
export interface SceneTimes {
  fajr: number
  sunrise: number
  zuhr: number
  asr: number
  maghrib: number
  isha: number
}

export interface MosqueScene {
  /** Compiles the shaders in the background. Without it the first frame stops the page for seconds. */
  prepare: () => Promise<void>
  set: (state: Partial<SceneState>) => void
  start: () => void
  stop: () => void
  /** The next frame shows the new state at once, without a smooth change. */
  snap: () => void
  frame: (dt: number) => void
  /** The room for the mosque on a phone has changed. */
  fit: () => void
  /** Called right after every frame: only then the picture can be copied from the canvas. */
  onFrame: (shown: (() => void) | null) => void
  dispose: () => void
}

/**
 * On a phone there are 15 frames a second, 30 under a finger, and the mosque stands on the right, as on the photographs,
 * above the list: phone gives where it begins, in pixels of the canvas.
 */
export function createScene(canvas: HTMLCanvasElement, phone?: () => number): MosqueScene
export function skyFromTimes(
  now: number, times: SceneTimes, date?: Date, place?: { lat: number; lng: number } | null,
): Pick<SceneState, 'phi' | 'crowd' | 'phase' | 'moonAlt' | 'moonX'>
