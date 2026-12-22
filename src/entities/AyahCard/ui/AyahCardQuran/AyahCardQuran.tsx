import type { ReactNode } from 'react'
import { Bookmark, LoaderCircle, Pause, Play } from 'lucide-react'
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
  /** Reading in the reader's own language, without the Arabic text. */
  translationOnly?: boolean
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
  showTranslation, showTranscription, translationOnly, active, playing, audioLoading, bookmarked, onPlay, onBookmark,
  surahName, onReveal, footer, words, playingWord, onPlayWord,
}: Props) => {
  const { t } = useTranslation()
  const [chapter, verse] = verse_key.split(':').map(Number)
  const transcriptionVisible = showTranscription && !translationOnly
  const { currentData, isError, refetch } = useGetTransliterationQuery(chapter, {
    skip: !transcriptionVisible,
  })
  const AudioIcon = audioLoading ? LoaderCircle : playing ? Pause : Play
  const actionLabel = `${t(playing ? 'Пауза' : 'Воспроизвести')} · ${verse_key}`
  const bookmarkLabel = `${t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')} · ${verse_key}`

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
      ) : !translationOnly && (
        <div className={styles.arabic} lang="ar" dir="rtl">
          <AyahWords html={text_uthmani_tajweed || text_uthmani} words={words}
            reciting={active} playingWord={playingWord} onPlayWord={onPlayWord} />
        </div>
      )}

      {transcriptionVisible && (
        <div className={styles.transcription}>
          {isError ? (
            <div role="alert">
              {t('Не удалось загрузить транскрипцию')}{' '}
              <button type="button" className={styles.retry} onClick={() => void refetch()}>{t('Повторить')}</button>
            </div>
          ) : (
            <p lang="ar-Latn">{currentData?.[verse] ?? `${t('Загрузка')}…`}</p>
          )}
        </div>
      )}

      {(showTranslation || translationOnly) && translations?.map(translation => (
        <p key={translation.id} className={styles.translation} data-only={translationOnly || undefined}
          lang={translationLocale}>
          {stripHtml(translation.text)}
        </p>
      ))}
      {footer}
    </article>
  )
}
