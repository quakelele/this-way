export interface Tafsir {
  text: string
  /** The ayahs of the surah that share the text, in their order. */
  verseKeys: string[]
}

export interface ApiTafsir {
  text: string
  verses: Record<string, { id: number }>
}

/**
 * Ayahs that do belong to the text before them: refrains and short continuations.
 * Found by comparing with another edition of the same tafsir.
 */
const WITH_PREVIOUS = new Set([
  '2:281', '6:29', '12:86', '18:38', '23:114', '28:73', '48:13', '51:5', '51:6', '54:32', '54:40', '55:25', '55:28',
  '55:36', '77:24', '77:34', '77:40', '78:36',
])

/**
 * One text of as-Saadi explains several ayahs and is written at the last of them, but the API gives it
 * to the ayahs that follow. So 112:1 would get the text about Abu Lahab from surah 111.
 * An ayah without its own text takes the next one of its surah.
 */
export const loadTafsir = async (verseKey: string, load: (verseKey: string) => Promise<ApiTafsir>): Promise<Tafsir> => {
  const [chapter, verse] = verseKey.split(':').map(Number)
  // The ayah that has the text, and those of the same surah the API adds to it.
  const read = async (number: number) => {
    const { text, verses } = await load(`${chapter}:${number}`)
    const [owner, ...others] = Object.entries(verses).sort(([, a], [, b]) => a.id - b.id).map(([key]) => key)
    const inSurah = others.filter(key => key.startsWith(`${chapter}:`))
    return {
      text, owner,
      before: inSurah.filter(key => WITH_PREVIOUS.has(key)),
      after: inSurah.filter(key => !WITH_PREVIOUS.has(key)),
    }
  }

  const given = await read(verse)
  if (WITH_PREVIOUS.has(verseKey)) return loadTafsir(given.owner, load)
  if (given.owner !== verseKey) {
    const last = given.after[given.after.length - 1]
    const next = await read(Number(last.split(':')[1]) + 1)
    return { text: next.text, verseKeys: [...given.after, next.owner, ...next.before] }
  }
  const earlier = verse > 1 ? (await read(verse - 1)).after : []
  return { text: given.text, verseKeys: [...earlier, verseKey, ...given.before] }
}
