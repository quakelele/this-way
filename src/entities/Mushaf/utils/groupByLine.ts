import type { MushafVerse, MushafWord } from '../model/types'

interface Line {
  words: MushafWord[]
  chapterStarts: number[]
}

// quran.com puts these words at the end of the line above, which then sticks out of the page.
// Keys are verse:position; checked by the width of every line of the 604 pages.
const LINE_FIXES: Record<string, number> = {
  '2:181:5': 15,
  '8:6:10': 12,
  '29:33:11': 6,
  '36:52:10': 13,
}

export function groupByLine(verses: MushafVerse[], page: number): Line[] {
  const lines = new Map<number, Line>()

  for (const verse of [...verses].sort((a, b) => a.id - b.id)) {
    const words = [...verse.words].sort((a, b) => a.position - b.position)
    const last = words[words.length - 1]
    for (const word of words) {
      if (word.page_number !== page || !Number.isInteger(word.line_number)) continue
      const lineNumber = LINE_FIXES[`${verse.verse_key}:${word.position}`] ?? word.line_number
      const line = lines.get(lineNumber) ?? { words: [], chapterStarts: [] }
      if (verse.verse_number === 1 && word.position === 1) {
        line.chapterStarts.push(Number(verse.verse_key.split(':')[0]))
      }
      line.words.push({
        ...word,
        line_number: lineNumber,
        verse_number: verse.verse_number,
        verse_key: verse.verse_key,
        isLastInVerse: word.id === last?.id,
      })
      lines.set(lineNumber, line)
    }
  }
  return [...lines].sort(([a], [b]) => a - b).map(([, line]) => line)
}
