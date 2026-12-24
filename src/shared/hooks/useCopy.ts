import { useEffect, useState } from 'react'

/** Where the site is not on https, or the browser is old, there is no clipboard for the pages. */
const copyByHand = (text: string) => {
  const field = document.createElement('textarea')
  field.value = text
  field.style.cssText = 'position:fixed;top:0;opacity:0'
  const focused = document.activeElement
  // Inside the open window: it does not let the focus out.
  const place = focused?.parentElement ?? document.body
  place.append(field)
  field.select()
  const done = document.execCommand('copy')
  field.remove()
  if (focused instanceof HTMLElement) focused.focus()
  if (!done) throw new Error('The text is not copied')
}

/** Copies a text and tells for a moment how it went. */
export const useCopy = () => {
  const [result, setResult] = useState<'done' | 'failed' | null>(null)

  useEffect(() => {
    if (!result) return
    const timer = window.setTimeout(() => setResult(null), 2500)
    return () => window.clearTimeout(timer)
  }, [result])

  const copy = async (text: string) => {
    try {
      try { await navigator.clipboard.writeText(text) } catch { copyByHand(text) }
      setResult('done')
    } catch {
      setResult('failed')
    }
  }

  const label = result === 'done' ? 'Скопировано' : result === 'failed' ? 'Не удалось скопировать' : 'Копировать'
  return { copy, copied: result === 'done', label }
}
