import { PHONE } from './constants'

/**
 * What the "back" of a phone does before the router hears of it: closes the window that is open,
 * and asks before it leaves the site. This module must be loaded before the router is made.
 *
 * Under the first page lies one more step of the history with the same address, the base.
 * Reaching it means that the next "back" leaves the site.
 */
interface StepState { idx?: number; base?: boolean; guard?: boolean }

const stateNow = (): StepState | null => window.history.state
const phone = window.matchMedia(PHONE)

const closers: (() => void)[] = []
const listeners = new Set<() => void>()
let index = stateNow()?.idx ?? 0
let guarded = !!stateNow()?.guard
let returning = false
let address = window.location.href
let leaving = false
let baseStep = 0

// The second "back" of the phone goes only one step, to an older visit: that one must leave at once.
const OLDER_VISIT = 'left-to-older-visit'

const START_PAGE = 'https://www.google.com/'

const setLeaving = (value: boolean) => {
  leaving = value
  if (value && baseStep > 0) sessionStorage.setItem(OLDER_VISIT, String(baseStep - 1))
  else sessionStorage.removeItem(OLDER_VISIT)
  listeners.forEach(listener => listener())
}

const putBase = () => {
  const state = stateNow()
  // Chrome skips the steps that were added before the first touch.
  // A tab that was just pressed has replaced the first page: the base is already under it.
  if (!phone.matches || !state || state.idx !== 0 || state.guard || guarded || leaving || returning) return
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  window.history.replaceState({ ...state, base: true }, '')
  window.history.pushState({ ...state, base: undefined, guard: true }, '')
  guarded = true
}

const comeBack = (steps: number) => {
  returning = true
  window.history.go(steps)
}

/** Closes the topmost open window, if there is one. */
const closeWindow = () => {
  if (document.querySelector('.ant-select-open')) {
    // The lists of antd are closed by a press outside of them.
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    return true
  }
  const close = closers[closers.length - 1]
  close?.()
  return !!close
}

const onPopState = (event: PopStateEvent) => {
  const state: StepState | null = event.state
  const to = state?.idx ?? 0
  if (returning) {
    returning = false
    event.stopImmediatePropagation()
    return
  }
  if (leaving) {
    event.stopImmediatePropagation()
    // One more "back" has met an older step of the site; otherwise it is the "forward" button.
    if (stepsBelow() < baseStep && canLeave()) leave()
    else setLeaving(false)
    return
  }
  if ((state?.base || to !== index) && closeWindow()) {
    event.stopImmediatePropagation()
    comeBack(index - to + (state?.base ? 1 : 0))
    return
  }
  if (state?.base) {
    event.stopImmediatePropagation()
    // A long way back stops at the first page, which is right above the base.
    if (index > 0) window.history.go(1)
    else if (phone.matches) {
      // The page may have changed since the base was put.
      window.history.replaceState(state, '', address)
      baseStep = stepsBelow()
      setLeaving(true)
    }
    else window.history.back()
    return
  }
  index = to
  guarded = !!state?.guard
}

window.addEventListener('popstate', onPopState, { capture: true })
;['pointerup', 'click', 'keydown'].forEach(name => window.addEventListener(name, putBase, { passive: true }))
// Back on the site from another one.
window.addEventListener('pageshow', event => { if (event.persisted && !passOlderVisit() && leaving) stay() })

/** The router has shown a page: a page that took the place of the first one stands above the base too. */
export const noteStep = () => {
  const state = stateNow()
  index = state?.idx ?? 0
  address = window.location.href
  if (index === 0 && guarded && state && !state.guard) window.history.replaceState({ ...state, guard: true }, '')
}

export const addCloser = (close: () => void) => {
  closers.push(close)
  return () => { closers.splice(closers.indexOf(close), 1) }
}

export const isLeaving = () => leaving
export const subscribeLeaving = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const stay = () => {
  setLeaving(false)
  comeBack(1)
}

// The site may have been opened in this tab before: those visits lie right below in the history.
// Chrome tells how many steps of this site there are, so leaving jumps over all of them at once.
interface SiteHistory { currentEntry: { index: number } | null; entries: () => unknown[] }
const siteHistory = (window as unknown as { navigation?: SiteHistory }).navigation
const stepsBelow = () => siteHistory?.currentEntry?.index ?? 0

/** Nothing lies before the site when its tab was opened by a link, and a site may not close its own tab. */
const canLeave = () => !siteHistory || window.history.length > siteHistory.entries().length

/** Goes to what was in the tab before the site. If there was nothing, a start page takes the place of the site. */
export const leave = () => {
  sessionStorage.removeItem(OLDER_VISIT)
  if (canLeave()) window.history.go(-stepsBelow() - 1)
  else window.location.replace(START_PAGE)
}

const passOlderVisit = () => {
  const passing = sessionStorage.getItem(OLDER_VISIT) === String(stepsBelow())
  sessionStorage.removeItem(OLDER_VISIT)
  if (passing && canLeave()) leave()
  return passing
}
passOlderVisit()
