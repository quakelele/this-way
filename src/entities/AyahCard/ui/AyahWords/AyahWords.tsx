import { useEffect, useMemo, useRef } from 'react'
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { useSpokenWord } from 'features/QuranPlayer/model/useSpokenWord'
import { readingArea } from 'features/QuranReader/lib/readingArea'
import type { VerseWord } from 'features/QuranReader/model/types'
import { useTranslation } from 'shared/hooks/useTranslation'
import { splitWords } from '../../lib/splitWords'
import { RenderTajweed } from '../RenderTajweed/RenderTajweed'
import styles from './AyahWords.module.scss'

interface AyahWordsProps {
  html: string
  words: VerseWord[]
  /** The reciter is reading this ayah. */
  reciting: boolean
  playingWord: number | null
  onPlayWord: (word: VerseWord) => void
  /** Comes after the last word. */
  children?: ReactNode
}

export const AyahWords = ({ html, words, reciting, playingWord, onPlayWord, children }: AyahWordsProps) => {
  const { t } = useTranslation()
  const spoken = useSpokenWord(reciting)
  const spokenElement = useRef<HTMLElement>(null)
  const wasInView = useRef(false)
  const { items, end } = useMemo(() => {
    const spoken = words.filter(word => word.char_type_name === 'word')
    const parts = splitWords(html, spoken.map(word => word.text_uthmani))
    return {
      items: spoken.map((word, index) => ({ word, content: RenderTajweed(parts.words[index]) })),
      end: parts.end && RenderTajweed(parts.end),
    }
  }, [html, words])

  // A long ayah scrolls after the reciter, unless the reader has scrolled away from the word.
  useEffect(() => {
    const element = spoken === null ? null : spokenElement.current
    if (!element) {
      wasInView.current = false
      return
    }
    const { top, bottom } = element.getBoundingClientRect()
    const inView = top > 0 && bottom < readingArea().bottom
    if (!inView && wasInView.current && top > 0 && top < window.innerHeight * 1.5) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      element.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
      return
    }
    wasInView.current = inView
  }, [spoken])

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
        <span key={word.id} ref={word.position === spoken ? spokenElement : undefined}
          className={styles.item} data-spoken={word.position === spoken || undefined}>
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
      {children}
    </div>
  )
}
