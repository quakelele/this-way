import { useState } from 'react'
import type { ReactNode } from 'react'
import { Bookmark, ChevronDown, LoaderCircle, Pause, Play } from 'lucide-react'
import type { Translations, VerseWord } from 'features/QuranReader/model/types'
import { useGetTransliterationQuery } from 'features/QuranReader/api/quranApi'
import { useTranslation } from 'shared/hooks/useTranslation'
import { stripHtml } from '../../helpers/stripHtml'
import { AyahWords } from '../AyahWords/AyahWords'
import styles from './AyahCardQuran.module.scss'

interface Props {
  translations: Translations[]
  text_uthmani: string
  text_uthmani_tajweed?: string
  verse_key: string
  words: VerseWord[]
  playingWord: number | null
  onPlayWord: (word: VerseWord) => void
  translationLocale?: string
  showTranslation: boolean
  showTranscription: boolean
  active: boolean
  playing: boolean
  audioLoading: boolean
  bookmarked: boolean
  onPlay: () => void
  onBookmark: () => void
  surahName?: string
  onReveal?: () => void
  footer?: ReactNode
}

export const AyahCardQuran = ({
  translations, text_uthmani, text_uthmani_tajweed, verse_key, translationLocale,
  showTranslation, showTranscription, active, playing, audioLoading, bookmarked, onPlay, onBookmark,
  surahName, onReveal, footer, words, playingWord, onPlayWord,
}: Props) => {
  const { t } = useTranslation()
  const [transcriptionOpen, setTranscriptionOpen] = useState(false)
  const transcriptionVisible = showTranscription && transcriptionOpen
  const { currentData, isFetching, isError, refetch } = useGetTransliterationQuery(verse_key, {
    skip: !transcriptionVisible,
  })
  const AudioIcon = audioLoading ? LoaderCircle : playing ? Pause : Play
  const actionLabel = `${t(playing ? 'Пауза' : 'Воспроизвести')} · ${verse_key}`
  const bookmarkLabel = `${t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')} · ${verse_key}`
  const transcriptionId = `transcription-${verse_key}`

  return (
    <article className={styles.ayahCard} data-playing={active || undefined}
      id={`ayah-${verse_key}`} tabIndex={-1} aria-labelledby={`verse-${verse_key}`}>
      <header className={styles.ayahHeader}>
        <div className={styles.identification}>
          <h2 id={`verse-${verse_key}`} className={styles.ayahNumber}>{verse_key}</h2>
          {surahName && <span>{surahName}</span>}
        </div>
        <div className={styles.actions}>
          <button className={styles.action} type="button" onClick={onPlay}
            aria-label={actionLabel} title={actionLabel} disabled={audioLoading} aria-busy={audioLoading}>
            <AudioIcon size={17} className={audioLoading ? styles.spin : undefined} aria-hidden="true" />
          </button>
          <button className={styles.action} type="button" onClick={onBookmark}
            aria-label={bookmarkLabel} title={bookmarkLabel} aria-pressed={bookmarked}>
            <Bookmark size={18} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
      </header>

      {onReveal ? (
        <button className={styles.reveal} type="button" onClick={onReveal}>{t('Показать арабский текст')}</button>
      ) : (
        <div className={styles.arabic} lang="ar" dir="rtl">
          <AyahWords html={text_uthmani_tajweed || text_uthmani} words={words}
            playingWord={playingWord} onPlayWord={onPlayWord} />
        </div>
      )}

      {showTranslation && translations?.map(translation => (
        <p key={translation.id} className={styles.translation} lang={translationLocale}>
          {stripHtml(translation.text)}
        </p>
      ))}

      {showTranscription && (
        <div className={styles.transcription}>
          <button type="button" className={styles.disclosure} aria-expanded={transcriptionOpen}
            aria-controls={transcriptionId} onClick={() => setTranscriptionOpen(value => !value)}>
            <ChevronDown size={15} aria-hidden="true" /> {t('Транскрипция')}
          </button>
          <div id={transcriptionId} hidden={!transcriptionVisible} className={styles.transcriptionContent}>
            {isError ? (
              <div role="alert">
                {t('Не удалось загрузить транскрипцию')}{' '}
                <button type="button" className={styles.disclosure} onClick={() => void refetch()}>{t('Повторить')}</button>
              </div>
            ) : isFetching ? (
              <span role="status">{t('Загрузка')}…</span>
            ) : (
              <p>{currentData?.data.text}</p>
            )}
          </div>
        </div>
      )}
      {footer}
    </article>
  )
}
