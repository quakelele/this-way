import { useMemo } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import type { VerseWord } from 'features/QuranReader/model/types'
import { useTranslation } from 'shared/hooks/useTranslation'
import { splitWords } from '../../lib/splitWords'
import { RenderTajweed } from '../RenderTajweed/RenderTajweed'
import styles from './AyahWords.module.scss'

interface AyahWordsProps {
  html: string
  words: VerseWord[]
  playingWord: number | null
  onPlayWord: (word: VerseWord) => void
}

export const AyahWords = ({ html, words, playingWord, onPlayWord }: AyahWordsProps) => {
  const { t } = useTranslation()
  const { items, end } = useMemo(() => {
    const spoken = words.filter(word => word.char_type_name === 'word')
    const parts = splitWords(html, spoken.map(word => word.text_uthmani))
    return {
      items: spoken.map((word, index) => ({ word, content: RenderTajweed(parts.words[index]) })),
      end: parts.end && RenderTajweed(parts.end),
    }
  }, [html, words])

  const play = (event: MouseEvent | KeyboardEvent) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[data-word]')?.dataset.word
    const word = items.find(item => String(item.word.id) === id)?.word
    // Selecting text to copy it also ends with a click.
    if (!word?.audio_url || window.getSelection()?.type === 'Range') return
    event.preventDefault()
    onPlayWord(word)
  }

  return (
    <div onClick={play} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') play(event) }}>
      {items.map(({ word, content }) => (
        <span key={word.id}>
          {/* A span, not a button: the text of a button cannot be selected and copied. */}
          {word.audio_url ? (
            <span className={styles.word} role="button" tabIndex={0} data-word={word.id}
              data-playing={playingWord === word.id || undefined} title={t('Прослушать слово')}>
              {content}
            </span>
          ) : content}{' '}
        </span>
      ))}
      {end}
    </div>
  )
}
