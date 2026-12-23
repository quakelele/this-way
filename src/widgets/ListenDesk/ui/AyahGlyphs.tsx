import type { KeyboardEvent, MouseEvent } from 'react'
import { mushafFontFamily } from 'entities/Mushaf/lib/mushafFont'
import type { VerseWord } from 'features/QuranReader/model/types'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './ListenDesk.module.scss'

interface AyahGlyphsProps {
  text: string
  words: VerseWord[]
  /** Position of the word the reciter is saying. */
  spoken: number | null
  playingWord: number | null
  onPlayWord: (word: VerseWord) => void
}

/** The ayah in the letters of the printed mushaf. The words that were said stay bright, the next ones wait. */
export const AyahGlyphs = ({ text, words, spoken, playingWord, onPlayWord }: AyahGlyphsProps) => {
  const { t } = useTranslation()
  const play = (event: MouseEvent | KeyboardEvent) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-word]')?.dataset.word
    const word = words.find(item => String(item.id) === id)
    if (!word?.audio_url) return
    event.preventDefault()
    onPlayWord(word)
  }
  return (
    <>
      {/* The glyphs are codes of the font, so screen readers get the real text. */}
      <span className={styles.realText}>{text}</span>
      <div className={styles.glyphs} onClick={play}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') play(event) }}>
        {words.map(word => {
          const state = playingWord === word.id || word.position === spoken ? 'now'
            : spoken !== null && word.position > spoken ? 'next' : undefined
          const props = {
            style: { fontFamily: mushafFontFamily(word.page_number) }, 'data-state': state,
            'data-spoken': word.position === spoken || undefined,
          }
          return word.char_type_name === 'end' || !word.audio_url
            ? <span key={word.id} {...props} data-end={word.char_type_name === 'end' || undefined} aria-hidden="true">{word.code_v2}</span>
            : (
              <span key={word.id} {...props} role="button" tabIndex={0} data-word={word.id}
                aria-label={word.text_uthmani} title={t('Прослушать слово')}>{word.code_v2}</span>
            )
        })}
      </div>
    </>
  )
}
