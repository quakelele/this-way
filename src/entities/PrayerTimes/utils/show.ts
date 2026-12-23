// The show of the prayer, in seconds: people come, pray and leave. In life they come for four minutes.
const [EMPTY, WALK, PRAY] = [2, 45, 95]
export const SHOW_LENGTH = EMPTY + WALK + PRAY + WALK + 3

/** How full the square is, from 0 to 1, so many seconds after the beginning. */
export const crowdOfShow = (seconds: number) => {
  const time = seconds - EMPTY
  return Math.max(0, Math.min(1, time / WALK, (WALK + PRAY + WALK - time) / WALK))
}
