interface Word {
  position: number
  char_type_name: string
  audio_url: string | null
}

// Files that hold the sound of the word next to them. Each is replaced by the same word of
// the same speaker from another verse, or by nothing when the word occurs only once.
const WRONG_FILES: Record<string, string | null> = {
  '2:235:30': '2:237:22',
  '4:110:3': '12:25:17',
  '4:110:4': '5:6:25',
  '5:17:33': '6:29:7',
  '5:59:14': '6:104:12',
  '9:69:8': null,
  '19:93:4': '5:32:38',
}

const wordAudio = (verseKey: string, position: number) => {
  const own = `${verseKey}:${position}`
  const word = own in WRONG_FILES ? WRONG_FILES[own] : own
  return word && `wbw/${word.split(':').map(part => part.padStart(3, '0')).join('_')}.mp3`
}

/**
 * The links quran.com gives count pause signs as words, so after a pause sign they lead to
 * a later word, or to no file at all. The files themselves are numbered by word position.
 */
export const withWordAudio = <V extends { verse_key: string; words: Word[] }>(verse: V): V => ({
  ...verse,
  words: verse.words.map(word => ({
    ...word,
    audio_url: word.char_type_name === 'word' ? wordAudio(verse.verse_key, word.position) : null,
  })),
})
