import { useEffect, useState } from 'react'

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
      await navigator.clipboard.writeText(text)
      setResult('done')
    } catch {
      setResult('failed')
    }
  }

  const label = result === 'done' ? 'Скопировано' : result === 'failed' ? 'Не удалось скопировать' : 'Копировать'
  return { copy, copied: result === 'done', label }
}
