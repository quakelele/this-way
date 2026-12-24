import { useEffect, useRef } from 'react'
import { addCloser } from 'shared/lib/backGuard'

/** The "back" of a phone closes this window instead of leaving the page. Every window needs it. */
export const useBackToClose = (open: boolean, onClose: () => void) => {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => open ? addCloser(() => close.current()) : undefined, [open])
}
