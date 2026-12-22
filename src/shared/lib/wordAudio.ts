interface Word {
  position: number
  char_type_name: string
  audio_url: string | null
}

const pad = (value: string | number) => String(value).padStart(3, '0')

/**
 * The links quran.com gives count pause signs as words, so after a pause sign they lead to
 * a later word, or to no file at all. The files themselves are numbered by word position.
 */
export const withWordAudio = <V extends { verse_key: string; words: Word[] }>(verse: V): V => {
  const [chapter, ayah] = verse.verse_key.split(':')
  return {
    ...verse,
    words: verse.words.map(word => ({
      ...word,
      audio_url: word.char_type_name === 'word'
        ? `wbw/${pad(chapter)}_${pad(ayah)}_${pad(word.position)}.mp3`
        : null,
    })),
  }
}
