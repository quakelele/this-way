import type { MushafVerse } from '../model/types'

/** The sign printed where a quarter of a hizb begins. */
export const QUARTER_SIGN = '۞'

/** Surahs that begin a new quarter. The mushaf does not print the sign before their first ayah. */
const QUARTER_SURAHS = new Set([
  1, 4, 5, 7, 8, 9, 15, 16, 17, 20, 21, 22, 23, 24, 25, 26, 27, 29, 30, 33, 40, 46, 49, 55, 56, 58, 62, 65, 66, 67, 68,
  69, 72, 75, 78, 80, 82, 84, 87, 90, 94,
])

const beginsQuarter = ({ verse_key, words }: MushafVerse) => {
  const [chapter, verse] = verse_key.split(':').map(Number)
  return words[0]?.text_uthmani.startsWith(QUARTER_SIGN) || (verse === 1 && QUARTER_SURAHS.has(chapter))
}

/** The juz and hizb of a page, and the quarter that begins on it: there is never more than one. */
export const pageParts = (verses: MushafVerse[], page: number) => {
  const start = verses.find(verse => verse.words[0]?.page_number === page && beginsQuarter(verse))
  return {
    juz: verses[0].juz_number,
    hizb: verses[0].hizb_number,
    start: start && {
      juz: start.juz_number,
      hizb: start.hizb_number,
      verseKey: start.verse_key,
      /** Quarters of the hizb already behind: 0 is the beginning of the hizb. */
      quarter: (start.rub_el_hizb_number - 1) % 4,
      juzBegins: start.rub_el_hizb_number % 8 === 1,
    },
  }
}
