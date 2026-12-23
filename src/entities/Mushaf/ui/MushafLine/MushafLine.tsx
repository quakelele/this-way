import { memo } from 'react'
import { Tooltip } from 'antd'
import type { MushafWord } from '../../model/types'
import { QUARTER_SIGN } from '../../lib/quranParts'
import styles from './MushafLine.module.scss'

interface Props {
  words: MushafWord[]
  full: boolean
  /** The ayah to pick out: the one being recited or jumped to. */
  targetVerse?: string
  spokenWord: number | null
  playingWord: number | null
  /** The translation of a word pops up over it: under the mouse, or while the word sounds. */
  hints: 'hover' | 'sound' | null
  onPlayWord: (word: MushafWord) => void
}

// The sign of a new quarter is the first glyph of the word after it.
const glyphs = ({ code_v2, text_uthmani }: MushafWord) => text_uthmani.startsWith(QUARTER_SIGN)
  ? <><span className={styles.quarter}>{code_v2[0]}</span>{code_v2.slice(1)}</>
  : code_v2

// code_v2 is a glyph code of the page font, so screen readers get the real text.
export const MushafLine = memo(({ words, full, targetVerse, spokenWord, onPlayWord, playingWord, hints }: Props) => (
  <div className={styles.line} data-short={!full || undefined}>
    {words.map(word => word.char_type_name === 'end' ? (
      <span key={word.id} className={styles.verseNumber} role="img" aria-label={String(word.verse_number)}>
        {word.code_v2}
      </span>
    ) : (
      <Tooltip key={word.id} placement="top" open={hints === 'sound' ? playingWord === word.id : undefined}
        title={hints ? [word.translation.text, word.transliteration.text].filter(Boolean).join(' · ') : ''}>
        {word.audio_url ? (
          <button type="button" className={styles.word} aria-label={word.text_uthmani} data-word
            onClick={() => onPlayWord(word)} data-playing={playingWord === word.id || undefined}
            data-spoken={(word.verse_key === targetVerse && word.position === spokenWord) || undefined}
            data-target={(targetVerse && word.verse_key === targetVerse) || undefined}>
            {glyphs(word)}
          </button>
        ) : (
          <span className={styles.word} role="img" aria-label={word.text_uthmani}>{glyphs(word)}</span>
        )}
      </Tooltip>
    ))}
  </div>
))
