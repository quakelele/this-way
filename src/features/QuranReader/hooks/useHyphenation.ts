import { useEffect, useState } from 'react'
import { loadHyphenation } from '../lib/hyphenate'

type Hyphenate = (text: string) => string

const loaded = new Map<string, Hyphenate>()
const asIs: Hyphenate = text => text

/** The rules of a language come as a file of their own. Until then, and without them, words are not broken. */
export const useHyphenation = (locale?: string): Hyphenate => {
  const [, setReady] = useState<string>()
  useEffect(() => {
    if (!locale || loaded.has(locale)) return
    let current = true
    loadHyphenation(locale).then(hyphenate => {
      loaded.set(locale, hyphenate ?? asIs)
      if (current) setReady(locale)
    }).catch(() => { /* The text is read without them. */ })
    return () => { current = false }
  }, [locale])
  return loaded.get(locale ?? '') ?? asIs
}
