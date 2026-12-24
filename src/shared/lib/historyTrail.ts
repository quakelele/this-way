const STORAGE_KEY = 'history-trail'

/** The router numbers the pages of the history from the first one opened on the site. */
const currentIndex = (): number => window.history.state?.idx ?? 0

const readTrail = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

/** Remembers which page is at which step: the browser itself does not tell. */
export const markStep = (pathname: string) => {
  const index = currentIndex()
  const trail = readTrail().slice(0, index)
  trail[index] = pathname
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trail))
  } catch {
    // Without the trail a section takes the place of the current page.
  }
}

/** How many steps back the page is, or 0 when it is not behind. */
export const stepsBackTo = (pathname: string) => {
  const index = currentIndex()
  const found = readTrail().slice(0, index).lastIndexOf(pathname)
  return found < 0 ? 0 : index - found
}
