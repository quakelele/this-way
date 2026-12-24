import type { MosqueScene, SceneState, SceneTimes } from './scene'

export interface LightState extends SceneState {
  /** The way of the moon over the night, 0 to 1. */
  moon: number
  /** The lights between the minarets; an empty word takes them off. */
  word: string
  /** On a phone the scene moves as the phone is tilted. */
  tilt: boolean
}

export interface LightScene extends Omit<MosqueScene, 'set'> {
  /** What this scene does not have, such as people, is left out by it. */
  set: (state: Partial<LightState>) => void
}

/** A picture laid out in depth: several times lighter than the scene of scene.js. On a phone there are 15 frames a second. */
export function createScene(canvas: HTMLCanvasElement, phone?: () => number): LightScene
export function skyFromTimes(now: number, times: SceneTimes, date?: Date): Pick<LightState, 'phi' | 'moon' | 'phase'>
