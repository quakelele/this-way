import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, Headphones, Repeat2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { AyahCardQuran } from 'entities/AyahCard/ui/AyahCardQuran/AyahCardQuran'
import { allahNames } from 'entities/AllahNames/model/names'
import { useNameBookmarks } from 'features/AllahNames/hooks/useNameBookmarks'
import { NamesGrid } from 'features/AllahNames/ui/NamesGrid/NamesGrid'
import { useFavorites } from 'features/Favorites/hooks/useFavorites'
import { readReaderReciter, trackId, useQuranPlayer, useWordAudio } from 'features/QuranPlayer/model/playerContext'
import type { QuranTrack } from 'features/QuranPlayer/model/playerContext'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { useTafsirBookmarks } from 'features/Tafsir/hooks/useTafsirBookmarks'
import { TafsirSheet } from 'features/Tafsir/ui/TafsirSheet'
import { ROUTE } from 'shared/lib/constants'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './BookmarkReader.module.scss'

type AyahTrack = Extract<QuranTrack, { kind: 'ayah' }>

interface BookmarkAyahProps {
  track: AyahTrack
  study: boolean
  translation: number
  translationLocale?: string
  onRemove: () => void
}

const BookmarkAyah = ({ track, study, translation, translationLocale, onRemove }: BookmarkAyahProps) => {
  const { verseKey } = track
  const { currentData, isError, refetch } = useGetVerseQuery({ verseKey, translation })
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const { playingWord, playWord } = useWordAudio()
  const [revealed, setRevealed] = useState(false)
  const [chapter] = verseKey.split(':')
  const surah = surahOptions[Number(chapter) - 1]
  const active = player.current !== null && trackId(player.current) === trackId(track)
  const playing = active && player.status === 'playing'
  const loading = active && player.status === 'loading'
  const target = `/${chapter}#ayah-${verseKey}`

  if (!currentData?.verse) {
    return (
      <div className={styles.placeholder} role={isError ? 'alert' : 'status'}>
        <strong>{verseKey}</strong>
        <span>{t(isError ? 'Не удалось загрузить аяты' : 'Загрузка аятов')}</span>
        {isError && <button className={styles.button} onClick={() => void refetch()}>{t('Повторить')}</button>}
        <Link className={styles.button} to={target}>{t('Открыть в суре')}</Link>
      </div>
    )
  }

  return (
    <AyahCardQuran {...currentData.verse} surahName={surah ? t(surah.label.russian) : undefined}
      showTranslation showTranscription={false} translationLocale={translationLocale}
      playingWord={playingWord} onPlayWord={playWord}
      active={active} playing={playing} audioLoading={loading}
      bookmarked onBookmark={onRemove} onPlay={() => player.toggleTrack(track)}
      onReveal={study && !revealed ? () => setRevealed(true) : undefined}
      footer={
        <div className={styles.cardActions}>
          <Link className={styles.inline} to={target}>
            {t('Открыть в суре')} <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          {study && (
            <button className={styles.inline} aria-pressed={active && player.repeat}
              onClick={() => {
                if (active && player.repeat) {
                  player.setRepeat(false)
                } else {
                  player.toggleTrack(track, true)
                }
              }}>
              <Repeat2 size={18} aria-hidden="true" />
              {t('Повтор аята')}
            </button>
          )}
          {study && revealed && (
            <button className={styles.inline} onClick={() => setRevealed(false)}>{t('Скрыть текст')}</button>
          )}
        </div>
      } />
  )
}

interface OpenedTafsir {
  verseKey: string
  translation?: string
}

interface TafsirBookmarkProps {
  verseKey: string
  translation: number
  onOpen: (tafsir: OpenedTafsir) => void
}

const TafsirBookmark = ({ verseKey, translation, onOpen }: TafsirBookmarkProps) => {
  const { t } = useTranslation()
  const { currentData } = useGetVerseQuery({ verseKey, translation })
  const surah = surahOptions[Number(verseKey.split(':')[0]) - 1]
  const text = currentData?.verse.translations?.[0] && stripHtml(currentData.verse.translations[0].text)
  return (
    <button type="button" className={styles.tafsir} aria-haspopup="dialog"
      onClick={() => onOpen({ verseKey, translation: text })}>
      <strong>{verseKey} {surah && t(surah.label.russian)}</strong>
      {text && <span>{text}</span>}
    </button>
  )
}

export const BookmarkReader = () => {
  const { t } = useTranslation()
  const { favorites, toggleFavorite } = useFavorites()
  const { bookmarks: nameBookmarks, toggleBookmark } = useNameBookmarks()
  const [params, setParams] = useSearchParams()
  const showNames = params.get('tab') === 'names'
  const showTafsirs = params.get('tab') === 'tafsirs'
  const { bookmarks: tafsirBookmarks } = useTafsirBookmarks()
  // Stays after closing, so that the sheet does not lose its text while it slides away.
  const [tafsir, setTafsir] = useState<OpenedTafsir | null>(null)
  const [tafsirOpen, setTafsirOpen] = useState(false)
  const names = allahNames.filter(item => nameBookmarks.includes(item.number))
  const { playQueue } = useQuranPlayer()
  const language = useSelector((state: RootState) => state.language.lang)
  const translation = optionsQuranReader.find(option => option.value === language.translationLanguage)
  const translationId = translation?.value ?? optionsQuranReader[0].value
  const { style } = useTextSize()
  const [study, setStudy] = useState(false)
  const [chapter, setChapter] = useState('')
  const reciter = readReaderReciter()
  const bookmarks = favorites.filter(key => /^\d+:\d+$/.test(key))
  const chapters = [...new Set(bookmarks.map(key => key.split(':')[0]))]
  const selectedChapter = chapters.includes(chapter) ? chapter : ''
  const tracks: AyahTrack[] = bookmarks
    .filter(key => !selectedChapter || key.startsWith(`${selectedChapter}:`))
    .map(verseKey => ({ kind: 'ayah', verseKey, reciter }))

  return (
    <main className={styles.page} style={style} data-reading-page>
      <Link className={styles.back} to={`/${ROUTE.READER}`}>
        <ArrowLeft size={18} aria-hidden="true" /> {t('Все суры')}
      </Link>
      <h1>{t('Закладки')}</h1>

      <div className={styles.tabs} role="group" aria-label={t('Закладки')}>
        <button className={styles.button} type="button" aria-pressed={!showNames && !showTafsirs}
          onClick={() => setParams({}, { replace: true })}>{t('Аяты')} · {bookmarks.length}</button>
        <button className={styles.button} type="button" aria-pressed={showNames}
          onClick={() => setParams({ tab: 'names' }, { replace: true })}>{t('Имена Аллаха')} · {names.length}</button>
        <button className={styles.button} type="button" aria-pressed={showTafsirs}
          onClick={() => setParams({ tab: 'tafsirs' }, { replace: true })}>{t('Толкования')} · {tafsirBookmarks.length}</button>
      </div>

      {showTafsirs ? (
        tafsirBookmarks.length ? (
          <ul className={styles.list}>
            {tafsirBookmarks.map(verseKey => (
              <li key={verseKey}>
                <TafsirBookmark verseKey={verseKey} translation={translationId}
                  onOpen={next => { setTafsir(next); setTafsirOpen(true) }} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{t('Откройте толкование аята и нажмите «В закладки», оно появится здесь')}</p>
        )
      ) : showNames ? (
        names.length ? (
          <NamesGrid names={names} bookmarks={nameBookmarks} onToggleBookmark={toggleBookmark} />
        ) : (
          <div className={styles.empty}>
            <p>{t('Отметьте закладкой имена, которые заучиваете, и они появятся здесь')}</p>
            <Link className={styles.back} to={`/${ROUTE.NAMES}`}>
              {t('Имена Аллаха')} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )
      ) : tracks.length ? (
        <>
          <div className={styles.toolbar}>
            <div className={styles.modes} role="group" aria-label={t('Режим закладок')}>
              <button className={styles.button} type="button" aria-pressed={!study} onClick={() => setStudy(false)}>{t('Чтение')}</button>
              <button className={styles.button} type="button" aria-pressed={study} onClick={() => setStudy(true)}>{t('Заучивание')}</button>
            </div>
            {chapters.length > 1 && (
              <select className={styles.select} value={selectedChapter} onChange={event => setChapter(event.target.value)}
                aria-label={t('Фильтр по суре')}>
                <option value="">{t('Все суры')}</option>
                {chapters.map(id => {
                  const name = surahOptions[Number(id) - 1]?.label.russian
                  return <option key={id} value={id}>{name ? t(name) : id}</option>
                })}
              </select>
            )}
            <button className={styles.button} onClick={() => playQueue(tracks)}>
              <Headphones size={17} aria-hidden="true" /> {t('Слушать закладки')}
            </button>
          </div>
          <ul className={styles.list}>
            {tracks.map(track => (
              <li key={`${track.verseKey}:${study}`}>
                <BookmarkAyah track={track} study={study} translation={translationId}
                  translationLocale={translation?.localLanguage} onRemove={() => toggleFavorite(track.verseKey)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={styles.empty}>{t('Пока нет закладок')}</p>
      )}
      {tafsir && <TafsirSheet {...tafsir} open={tafsirOpen} onClose={() => setTafsirOpen(false)} />}
    </main>
  )
}
