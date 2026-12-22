import { Tooltip } from 'antd'
import type { MushafWord } from '../../model/types'
import styles from './MushafLine.module.scss'

interface Props {
  words: MushafWord[]
  full: boolean
  targetVerse?: string
  playingWord: number | null
  onPlayWord: (word: MushafWord) => void
}

// code_v2 is a glyph code of the page font, so screen readers get the real text.
export const MushafLine = ({ words, full, targetVerse, onPlayWord, playingWord }: Props) => (
  <div className={styles.line} data-short={!full || undefined}>
    {words.map(word => word.char_type_name === 'end' ? (
      <span key={word.id} className={styles.verseNumber} role="img" aria-label={String(word.verse_number)}>
        {word.code_v2}
      </span>
    ) : (
      <Tooltip key={word.id} placement="top"
        title={[word.translation.text, word.transliteration.text].filter(Boolean).join(' · ')}>
        {word.audio_url ? (
          <button type="button" className={styles.word} aria-label={word.text_uthmani}
            onClick={() => onPlayWord(word)} data-playing={playingWord === word.id || undefined}
            data-target={(targetVerse && word.verse_key === targetVerse) || undefined}>
            {word.code_v2}
          </button>
        ) : (
          <span className={styles.word} role="img" aria-label={word.text_uthmani}>{word.code_v2}</span>
        )}
      </Tooltip>
    ))}
  </div>
)
