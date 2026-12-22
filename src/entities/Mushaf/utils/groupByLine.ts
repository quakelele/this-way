import type { MushafVerse, MushafWord } from '../model/types'

interface Line {
  words: MushafWord[]
  chapterStarts: number[]
}

export function groupByLine(verses: MushafVerse[], page: number): Line[] {
  const lines = new Map<number, Line>()

  for (const verse of [...verses].sort((a, b) => a.id - b.id)) {
    const words = [...verse.words].sort((a, b) => a.position - b.position)
    const last = words[words.length - 1]
    for (const word of words) {
      if (word.page_number !== page || !Number.isInteger(word.line_number)) continue
      const line = lines.get(word.line_number) ?? { words: [], chapterStarts: [] }
      if (verse.verse_number === 1 && word.position === 1) {
        line.chapterStarts.push(Number(verse.verse_key.split(':')[0]))
      }
      line.words.push({
        ...word,
        verse_number: verse.verse_number,
        verse_key: verse.verse_key,
        isLastInVerse: word.id === last?.id,
      })
      lines.set(word.line_number, line)
    }
  }
  return [...lines].sort(([a], [b]) => a - b).map(([, line]) => line)
}
