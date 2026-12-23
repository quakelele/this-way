/** The strip of the player covers this much of the bottom of the screen. */
const STRIP_HEIGHT = 38

const boundsOf = (selector: string) => document.querySelector(selector)?.getBoundingClientRect()

/** The part of the screen that no bar covers now. The toolbar is at the top on a computer and at the bottom elsewhere. */
export const readingArea = () => {
  const toolbar = boundsOf('[data-reader-toolbar]')
  const atBottom = !!toolbar && toolbar.top > window.innerHeight / 2
  return {
    top: Math.max(0, boundsOf('[data-site-header]')?.bottom ?? 0, atBottom ? 0 : toolbar?.bottom ?? 0),
    bottom: Math.min(window.innerHeight, atBottom ? toolbar.top : Infinity) - STRIP_HEIGHT,
  }
}
