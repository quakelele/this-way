import { useEffect, useState } from 'react'

const leave = () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => { /* Already left. */ }) }

/** The page on the whole screen. Browsers allow it only after a press, and `toggle` is missing where they do not at all. */
export const useFullscreen = () => {
  const [active, setActive] = useState(() => !!document.fullscreenElement)

  useEffect(() => {
    const onChange = () => setActive(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      leave()
    }
  }, [])

  const toggle = () => {
    if (document.fullscreenElement) leave()
    else void document.documentElement.requestFullscreen().catch(() => { /* The browser did not allow it. */ })
  }

  return { active, toggle: document.fullscreenEnabled ? toggle : undefined }
}
