import { useCallback, useEffect, useState } from 'react'
import type { MushafWord } from '../model/types'

// Each page of the printed Madani mushaf (QCF V2) has its own font. Its glyphs are drawn
// so that every full line of the page has the same width, about 15.3 to 16 em.
const FONT_URL = 'https://verses.quran.foundation/fonts/quran/hafs/v2/woff2'
const FULL_LINE_EM = 15

export const mushafFontFamily = (page: number) => `mushaf-v2-p${page}`

const loaded = new Set<number>()

export async function loadFont(page: number) {
  if (loaded.has(page)) return
  const font = new FontFace(mushafFontFamily(page), `url(${FONT_URL}/p${page}.woff2)`)
  await font.load()
  document.fonts.add(font)
  loaded.add(page)
}

export function useMushafFont(page: number) {
  const [result, setResult] = useState<{ page: number; ok: boolean } | null>(
    // A page seen before is shown at once.
    () => loaded.has(page) ? { page, ok: true } : null,
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadFont(page).then(
      () => { if (active) setResult({ page, ok: true }) },
      () => { if (active) setResult({ page, ok: false }) },
    )
    return () => { active = false }
  }, [page, attempt])

  const retry = useCallback(() => {
    setResult(null)
    setAttempt(value => value + 1)
  }, [])

  const current = result?.page === page ? result : null
  return { ready: current?.ok === true, isError: current?.ok === false, retry }
}

const canvas = document.createElement('canvas').getContext('2d')

/** Short lines (the first two pages and the ends of some surahs) are centred in print. */
export function isFullLine(words: MushafWord[], page: number) {
  if (!canvas) return true
  canvas.font = `100px ${mushafFontFamily(page)}`
  const width = words.reduce((sum, word) => sum + canvas.measureText(word.code_v2).width, 0)
  return width / 100 > FULL_LINE_EM
}
