/** An invisible sign inside a word: the word may be broken there, and only then a hyphen is seen. */
const SHY = '\u00AD'
/** Fewer letters are not torn off a word. */
const MIN_EDGE = 3
/** The names of Allah, of the Quran and of the Prophet ﷺ stay whole. */
const NO_BREAK = /^(аллах|господ|коран|мухаммад|allah|rəbb|rabb|quran|qur|kur.?an|məhəmməd|muhammed|muhammad|lord|god)/i

type SplitWord = (word: string) => string

const withHyphen = (pattern: { hyphenateSync: (text: string, options: { hyphenChar: string }) => string }): SplitWord =>
  word => pattern.hyphenateSync(word, { hyphenChar: SHY })

/** In Azerbaijani a syllable begins with the last consonant before a vowel, and there is one vowel in each. */
const splitAzerbaijani: SplitWord = word =>
  word.replace(/[^aeəıioöuü]?[aeəıioöuü]/gi, (syllable, at: number) => at ? SHY + syllable : syllable)

const SPLITTERS: Record<string, () => Promise<SplitWord>> = {
  ru: async () => withHyphen((await import('hyphen/ru')).default),
  tr: async () => withHyphen((await import('hyphen/tr')).default),
  en: async () => withHyphen((await import('hyphen/en-us')).default),
  az: async () => splitAzerbaijani,
}

/** The translation with the places where its words may be broken. For the screen only: the text to copy or share has none. */
const hyphenate = (text: string, split: SplitWord) => withoutHyphens(text).replace(/\p{L}+/gu, (word: string) => {
  if (word.length < MIN_EDGE * 2 || NO_BREAK.test(word)) return word
  const [first, ...parts] = split(word).split(SHY)
  let result = first
  let done = first.length
  for (const part of parts) {
    if (done >= MIN_EDGE && word.length - done >= MIN_EDGE) result += SHY
    result += part
    done += part.length
  }
  return result
})

export const withoutHyphens = (text: string) => text.split(SHY).join('')

export const loadHyphenation = async (locale: string) => {
  const split = await SPLITTERS[locale]?.()
  if (!split) return undefined
  const ready = new Map<string, string>()
  return (text: string): string => {
    const known = ready.get(text)
    if (known !== undefined) return known
    const result = hyphenate(text, split)
    ready.set(text, result)
    return result
  }
}
