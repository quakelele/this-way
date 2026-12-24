import type { SceneState } from 'assets/3dtimes/scene'
import type { TimeOfSky } from './sky'

/**
 * The colours of the two flags, from left to right. The sky and the mosque were measured in OKLCH in every weather.
 * The live scene is always of one warm hue, about 60°, and only its strength changes: blue is the opposite of it.
 * So the flag of the next prayer goes from wine to honey (20° to 68°) and is as strong or as pale as the scene,
 * and the flag of the weather has the hue of the sky, which on the photographs is a little blue at night and in the snow.
 */
const CLOTHS = {
  clear: {
    next: ['#5e1d25', '#8f461a', '#a3650f'],
    scene: ['#3a271b', '#563a27', '#6d4c33'], photo: ['#3a271b', '#563a27', '#6d4c33'],
  },
  night: {
    next: ['#471619', '#5e2e14', '#774e1c'],
    scene: ['#2e190a', '#3d2917', '#4f3b28'], photo: ['#1d1d2f', '#2b2c3f', '#3d3d52'],
  },
  clouds: {
    next: ['#512c2c', '#6e4836', '#856542'],
    scene: ['#3f2b1d', '#523e2e', '#64513f'], photo: ['#342f2b', '#47413d', '#5a5450'],
  },
  rain: {
    next: ['#412525', '#5a3d30', '#71583d'],
    scene: ['#372416', '#493626', '#5c4937'], photo: ['#29282f', '#3a3a41', '#4d4c53'],
  },
  snow: {
    next: ['#543b3b', '#6d5449', '#826d57'],
    scene: ['#4b392c', '#5e4c3d', '#71604f'], photo: ['#3a3c48', '#4c4f5b', '#60636f'],
  },
  dark: {
    next: ['#3a1d1d', '#503224', '#674d30'],
    scene: ['#2a180c', '#392719', '#4a3929'], photo: ['#1c1c26', '#2a2a35', '#3c3c47'],
  },
}

/** `dark` is the rain, the snow or the clouds at night. Always the same objects, so the flags are not drawn anew. */
export const clothsOf = (weather: SceneState['weather'], time: TimeOfSky, isLive: boolean) => {
  const { next, scene, photo } = CLOTHS[time !== 'night' ? weather : weather === 'clear' ? 'night' : 'dark']
  return { next, weather: isLive ? scene : photo }
}
