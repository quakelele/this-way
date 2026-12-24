import { useEffect, useState } from 'react'
import { ConfigProvider, Select } from 'antd'
import { ArrowLeft, ArrowUpRight, Check, Headphones, Repeat2, RotateCcw } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { AyahCardQuran } from 'entities/AyahCard/ui/AyahCardQuran/AyahCardQuran'
import { allahNames } from 'entities/AllahNames/model/names'
import { useNameBookmarks } from 'features/AllahNames/hooks/useNameBookmarks'
import { NamesGrid } from 'features/AllahNames/ui/NamesGrid/NamesGrid'
import { useFavorites } from 'features/Favorites/hooks/useFavorites'
import { useQuranPlayer, useWordAudio } from 'features/QuranPlayer/model/playerContext'
import type { QuranTrack } from 'features/QuranPlayer/model/playerContext'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { useTafsirBookmarks } from 'features/Tafsir/hooks/useTafsirBookmarks'
import { TafsirSheet } from 'features/Tafsir/ui/TafsirSheet'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { ROUTE } from 'shared/lib/constants'
import { SectionLink } from 'shared/ui/SectionLink/SectionLink'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './BookmarkReader.module.scss'

type AyahTrack = Extract<QuranTrack, { kind: 'ayah' }>

interface BookmarkAyahProps {
  track: AyahTrack
  study: boolean
  translation: number
  translationLocale?: string
  /** The reader checked it and knows the ayah by heart. */
  known: boolean
  onKnownChange: (known: boolean) => void
  /** The only card on the page. */
  alone?: boolean
  onRemove: () => void
}

const BookmarkAyah = ({ track, study, translation, translationLocale, known, onKnownChange, alone, onRemove }: BookmarkAyahProps) => {
  const { verseKey } = track
  const { currentData, isError, refetch } = useGetVerseQuery({ verseKey, translation })
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const { playingWord, playWord } = useWordAudio()
  const [revealed, setRevealed] = useState(known)
  const [chapter] = verseKey.split(':')
  const surah = surahOptions[Number(chapter) - 1]
  const active = player.current?.kind === 'ayah' && player.current.verseKey === verseKey
  const playing = active && player.status === 'playing'
  const loading = active && player.status === 'loading'
  const target = `/${chapter}#ayah-${verseKey}`

  if (!currentData?.verse) {
    return (
      <div className={styles.placeholder} role={isError ? 'alert' : 'status'}>
        <strong>{verseKey}</strong>
        <span>{t(isError ? 'Не удалось загрузить аяты' : 'Загрузка аятов')}</span>
        {isError && <button className={styles.link} onClick={() => void refetch()}>{t('Повторить')}</button>}
        <Link className={styles.link} to={target}>{t('Открыть в суре')}</Link>
      </div>
    )
  }

  return (
    <AyahCardQuran {...currentData.verse} surah={surah && { name: t(surah.label.russian), href: target }} alone={alone}
      showTranslation showTranscription={false} translationLocale={translationLocale}
      playingWord={playingWord} onPlayWord={playWord}
      active={active} playing={playing} audioLoading={loading}
      bookmarked onBookmark={onRemove} onPlay={() => playing ? player.toggle() : player.toggleTrack(track)}
      onReveal={study && !revealed ? () => setRevealed(true) : undefined}
      footer={study && revealed && (
        <div className={styles.check}>
          <button type="button" className={styles.again} onClick={() => { onKnownChange(false); setRevealed(false) }}>
            <RotateCcw size={16} aria-hidden="true" /> {t('Ещё раз')}
          </button>
          <button type="button" className={styles.know} aria-pressed={known} onClick={() => onKnownChange(!known)}>
            {known && <Check size={17} aria-hidden="true" />} {t('Помню')}
          </button>
          <button type="button" className={styles.repeat} aria-pressed={active && player.repeat}
            aria-label={t('Повтор аята')} title={t('Повтор аята')}
            onClick={() => {
              if (active && player.repeat) player.setRepeat(false)
              else player.toggleTrack(track, true)
            }}>
            <Repeat2 size={18} aria-hidden="true" />
          </button>
        </div>
      )} />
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

/** How long a removed bookmark can be brought back. */
const UNDO_TIME = 6000

interface Removed {
  label: string
  restore: () => void
}

export const BookmarkReader = () => {
  const { t } = useTranslation()
  const { favorites, toggleFavorite, restoreFavorite } = useFavorites()
  const { bookmarks: nameBookmarks, toggleBookmark, restoreBookmark } = useNameBookmarks()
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
  const [known, setKnown] = useState<string[]>([])
  // A new round hides all the ayahs again.
  const [round, setRound] = useState(0)
  // On a computer the ayahs are learned one at a time.
  const [chosen, setChosen] = useState('')
  const isWide = useMediaQuery('(min-width: 1024px)')
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20', colorBgContainer: '#181b20', colorBorder: '#393332' })
  const [removed, setRemoved] = useState<Removed | null>(null)
  const { reciter } = useQuranPlayer()
  const bookmarks = favorites.filter(key => /^\d+:\d+$/.test(key))
  const chapters = [...new Set(bookmarks.map(key => key.split(':')[0]))]
  const selectedChapter = chapters.includes(chapter) ? chapter : ''
  const tracks: AyahTrack[] = bookmarks
    .filter(key => !selectedChapter || key.startsWith(`${selectedChapter}:`))
    .map(verseKey => ({ kind: 'ayah', verseKey, reciter }))

  const knownCount = tracks.filter(track => known.includes(track.verseKey)).length

  useEffect(() => {
    if (!removed) return
    const timer = window.setTimeout(() => setRemoved(null), UNDO_TIME)
    return () => window.clearTimeout(timer)
  }, [removed])

  const nameOf = (id: string) => {
    const name = surahOptions[Number(id) - 1]?.label.russian
    return name ? t(name) : id
  }
  const studied = tracks.find(track => track.verseKey === chosen) ?? tracks[0]
  const onKnownChange = (verseKey: string, value: boolean) => {
    const others = known.filter(key => key !== verseKey)
    setKnown(value ? [...others, verseKey] : others)
    if (!value || !isWide) return
    // On to the next ayah that is not known yet.
    const place = tracks.findIndex(track => track.verseKey === verseKey)
    const next = [...tracks.slice(place + 1), ...tracks.slice(0, place)].find(track => !known.includes(track.verseKey))
    if (next) setChosen(next.verseKey)
  }
  const ayah = (track: AyahTrack) => (
    <BookmarkAyah track={track} study={study} alone={study && isWide} translation={translationId}
      translationLocale={translation?.localLanguage} known={known.includes(track.verseKey)}
      onKnownChange={value => onKnownChange(track.verseKey, value)}
      onRemove={() => removeAyah(track.verseKey)} />
  )
  // Two columns on a computer: the cards have different heights, and in rows there would be holes.
  const columns = isWide ? [0, 1].map(column => tracks.filter((_, index) => index % 2 === column)) : [tracks]
  const score = `${t('Помню')} ${knownCount} ${t('из')} ${tracks.length}`
  const allKnown = knownCount === tracks.length
  const again = (
    <button type="button" onClick={() => { setKnown([]); setRound(round + 1); setChosen('') }}>
      <RotateCcw size={15} aria-hidden="true" /> {t('Начать заново')}
    </button>
  )
  const showAyahs = !showNames && !showTafsirs

  const removeAyah = (verseKey: string) => {
    const index = favorites.indexOf(verseKey)
    toggleFavorite(verseKey)
    setRemoved({ label: verseKey, restore: () => restoreFavorite(verseKey, index) })
  }
  const removeName = (number: number) => {
    const name = allahNames.find(item => item.number === number)
    toggleBookmark(number)
    setRemoved({ label: `«${name?.[language.localLanguage === 'az' ? 'az' : 'ru'].name}»`, restore: () => restoreBookmark(number) })
  }

  const tabs = [
    { label: 'Аяты', count: bookmarks.length, selected: showAyahs, params: undefined },
    { label: isWide ? 'Имена Аллаха' : 'Имена', count: names.length, selected: showNames, params: { tab: 'names' } },
    { label: 'Тафсир', count: tafsirBookmarks.length, selected: showTafsirs, params: { tab: 'tafsirs' } },
  ]

  return (
    <main className={styles.page} style={style} data-reading-page data-flat-page>
      <header className={styles.head}>
        <SectionLink className={styles.back} to={`/${ROUTE.READER}`} aria-label={t('Все суры')}>
          <ArrowLeft size={20} aria-hidden="true" />
        </SectionLink>
        <h1>{t('Закладки')}</h1>
        {showAyahs && tracks.length > 0 && (
          <button type="button" className={styles.listen} onClick={() => playQueue(tracks)} title={t('Слушать закладки')}>
            <Headphones size={18} aria-hidden="true" /> {t(isWide ? 'Слушать закладки' : 'Слушать')}
          </button>
        )}
      </header>

      <div className={styles.bar}>
        <div className={styles.tabs} role="group" aria-label={t('Закладки')}>
          {tabs.map(tab => (
            <button key={tab.label} type="button" aria-pressed={tab.selected} onClick={() => setParams(tab.params, { replace: true })}>
              {t(tab.label)} <small>{tab.count}</small>
            </button>
          ))}
        </div>
        {showAyahs && tracks.length > 0 && (
          <>
            {chapters.length > 1 && (
              <ConfigProvider theme={antdTheme}>
                <Select className={styles.select} value={selectedChapter} onChange={setChapter} popupMatchSelectWidth={false}
                  aria-label={t('Фильтр по суре')}
                  options={[{ value: '', label: t('Все суры') }, ...chapters.map(id => ({ value: id, label: nameOf(id) }))]} />
              </ConfigProvider>
            )}
            <div className={styles.modes} role="group" aria-label={t('Режим закладок')}>
              <button type="button" aria-pressed={!study} onClick={() => setStudy(false)}>{t('Чтение')}</button>
              <button type="button" aria-pressed={study} onClick={() => setStudy(true)}>{t('Заучивание')}</button>
            </div>
          </>
        )}
      </div>

      {showTafsirs ? (
        tafsirBookmarks.length ? (
          <ul className={`${styles.list} ${styles.tafsirs}`}>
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
          <NamesGrid names={names} bookmarks={nameBookmarks} onToggleBookmark={removeName} />
        ) : (
          <div className={styles.empty}>
            <p>{t('Отметьте закладкой имена, которые заучиваете, и они появятся здесь')}</p>
            <Link className={styles.link} to={`/${ROUTE.NAMES}`}>
              {t('Имена Аллаха')} <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )
      ) : study && isWide && studied ? (
        <div className={styles.study}>
          <div className={styles.picker}>
            <div className={styles.score}><strong role="status">{score}</strong>{allKnown && again}</div>
            <ul>
              {tracks.map(({ verseKey }) => (
                <li key={verseKey}>
                  <button type="button" aria-current={verseKey === studied.verseKey || undefined} onClick={() => setChosen(verseKey)}>
                    <strong>{verseKey}</strong>
                    <span>{nameOf(verseKey.split(':')[0])}</span>
                    {known.includes(verseKey) && <Check size={16} role="img" aria-label={t('Помню')} />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div key={`${studied.verseKey}:${round}`}>{ayah(studied)}</div>
        </div>
      ) : tracks.length ? (
        <>
          {study && (
            <div className={styles.score}>
              {allKnown ? again : <span>{t('Вспомните аят и проверьте себя')}</span>}
              <strong role="status">{score}</strong>
            </div>
          )}
          <div className={styles.columns}>
            {columns.map((column, index) => (
              <ul key={index} className={styles.list}>
                {column.map(track => <li key={`${track.verseKey}:${study}:${round}`}>{ayah(track)}</li>)}
              </ul>
            ))}
          </div>
        </>
      ) : (
        <p className={styles.empty}>{t('Пока нет закладок')}</p>
      )}
      <div className={styles.toast} role="status" data-visible={!!removed || undefined}>
        {removed && (
          <>
            <span>{t('Закладка')} {removed.label} {t('убрана')}</span>
            <button type="button" onClick={() => { removed.restore(); setRemoved(null) }}>{t('Вернуть')}</button>
          </>
        )}
      </div>
      {tafsir && <TafsirSheet {...tafsir} open={tafsirOpen} onClose={() => setTafsirOpen(false)} />}
    </main>
  )
}
