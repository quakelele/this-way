import { useState } from 'react'
import { ArrowRight, Bookmark, BookOpen, Check, ListPlus, LoaderCircle, Pause, Play, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { SurahCard } from 'entities/Surah/ui/SurahCard/SurahCard'
import { useTranslation } from 'shared/hooks/useTranslation'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { ayahPath, mushafPath, readReadingPosition } from 'features/QuranReader/lib/readingPosition'
import { ROUTE } from 'shared/lib/constants'
import { readReaderReciter, trackId, useQuranPlayer, useSurahInPlayer } from 'features/QuranPlayer/model/playerContext'
import { PlayingBars } from 'shared/ui/PlayingBars/PlayingBars'
import { filterSurahs } from '../../lib/filterSurahs'
import styles from './SurahList.module.scss'

export const SurahsList = () => {
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const reciter = readReaderReciter()
  const queuedTracks = new Set(player.queue.map(trackId))
  const surahInPlayer = useSurahInPlayer()
  const { currentData, isError, refetch } = useGetSurahListByLanguageQuery({ localLanguage })
  const [search, setSearch] = useState('')
  const [position] = useState(readReadingPosition)
  const [lastChapter, lastVerse] = position?.verseKey.split(':') ?? []
  const lastSurah = surahOptions[Number(lastChapter) - 1]?.label
  const resumePath = position && (position.page
    ? mushafPath(lastChapter, position.page, position.verseKey) : ayahPath(position.verseKey))
  const chapters = filterSurahs(currentData?.chapters, search)

  return (
    <main className={styles.container} data-reading-page>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('Священный Коран')}</h1>
        <Link className={styles.link} to={`/${ROUTE.BOOKMARK}`}>
          <Bookmark size={17} aria-hidden="true" />
          {t('Закладки')}
        </Link>
      </header>

      {position && resumePath && lastSurah && (
        <Link className={styles.resume} to={resumePath}>
          <BookOpen size={24} aria-hidden="true" />
          <span>
            <strong>{t('Продолжить чтение')}</strong>
            {lastChapter}. {t(lastSurah.russian)}, {position.page
              ? `${t('Мусхаф')}, ${t('Страница').toLowerCase()} ${position.page}`
              : `${t('Аят').toLowerCase()} ${lastVerse}`}
          </span>
          <ArrowRight size={20} aria-hidden="true" />
        </Link>
      )}

      <label className={styles.search}>
        <Search size={18} aria-hidden="true" />
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          aria-label={t('Название или номер суры')} placeholder={t('Название или номер суры')} />
      </label>

      {chapters?.length ? (
        <ul className={styles.grid}>
          {chapters.map(surah => {
            const track = { kind: 'surah', chapterId: surah.id, reciter } as const
            const live = surahInPlayer?.chapterId === surah.id ? surahInPlayer : undefined
            const playing = live?.status === 'playing'
            const loading = live?.status === 'loading'
            const reading = String(surah.id) === lastChapter
            const name = t(surahOptions[surah.id - 1].label.russian)
            const sounding = !!live?.verse && (playing || loading)
            const note = sounding ? `${t('Звучит аят')} ${live.verse}`
              : reading ? <><BookOpen size={13} aria-hidden="true" /> {t('Вы на аяте')} {lastVerse} {t('из')} {surah.verses_count}</>
                : live?.verse ? `${t('Остановились на аяте')} ${live.verse}` : undefined
            // The row opens the ayah that it names.
            const to = reading && resumePath && !sounding ? resumePath
              : live?.verse ? ayahPath(`${surah.id}:${live.verse}`) : undefined
            const play = () => {
              if (live) player.toggleTrack(live.track)
              else player.playChapterFrom(surah.id, reciter)
            }
            const queued = queuedTracks.has(trackId(track))
            return (
              <li key={surah.id} className={styles.row} data-mark={live && (sounding || !reading) ? 'live' : reading ? 'reading' : undefined}>
                <SurahCard {...surah} to={to} note={note} badge={playing ? <PlayingBars /> : undefined} />
                <div className={styles.actions}>
                  <button onClick={play} disabled={loading}
                    aria-label={`${t(playing ? 'Пауза' : 'Слушать суру целиком')} · ${name}`}>
                    {loading ? <LoaderCircle size={17} className={styles.spin} aria-hidden="true" />
                      : playing ? <Pause size={17} fill="currentColor" aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                  </button>
                  <button className={styles.queue} onClick={() => player.add(track)} disabled={queued}
                    aria-label={`${t(queued ? 'В очереди' : 'В очередь')} · ${name}`}>
                    {queued ? <Check size={17} aria-hidden="true" /> : <ListPlus size={17} aria-hidden="true" />}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className={styles.status} role={isError ? 'alert' : 'status'}>
          <p>{t(isError ? 'Не удалось загрузить список сур' : currentData ? 'Суры не найдены' : 'Загрузка')}</p>
          {isError && <button className={styles.link} onClick={() => void refetch()}>{t('Повторить')}</button>}
        </div>
      )}
    </main>
  )
}
