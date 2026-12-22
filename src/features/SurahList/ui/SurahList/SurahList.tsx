import { useState } from 'react'
import { ArrowRight, Bookmark, BookOpen, Check, ListPlus, Pause, Play, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { SurahCard } from 'entities/Surah/ui/SurahCard/SurahCard'
import { useTranslation } from 'shared/hooks/useTranslation'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { ayahPath, mushafPath, readReadingPosition } from 'features/QuranReader/lib/readingPosition'
import { ROUTE } from 'shared/lib/constants'
import { readReaderReciter, trackId, useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import styles from './SurahList.module.scss'

const normalize = (text: string) => text.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase().trim()

export const SurahsList = () => {
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const reciter = readReaderReciter()
  const queuedTracks = new Set(player.queue.map(trackId))
  const currentId = player.current ? trackId(player.current) : null
  const { currentData, isError, refetch } = useGetSurahListByLanguageQuery({ localLanguage })
  const [search, setSearch] = useState('')
  const [position] = useState(readReadingPosition)
  const [lastChapter, lastVerse] = position?.verseKey.split(':') ?? []
  const lastSurah = surahOptions[Number(lastChapter) - 1]?.label
  const filter = normalize(search)
  const chapters = currentData?.chapters.filter(surah => {
    const option = surahOptions[surah.id - 1]?.label
    return [String(surah.id), surah.name_arabic, surah.name_simple, surah.name_complex,
      surah.translated_name.name, option?.russian, option?.azerbaijani]
      .some(value => value && normalize(value).includes(filter))
  })

  return (
    <main className={styles.container} data-reading-page>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('Священный Коран')}</h1>
        <Link className={styles.link} to={`/${ROUTE.BOOKMARK}`}>
          <Bookmark size={17} aria-hidden="true" />
          {t('Закладки')}
        </Link>
      </header>

      {position && lastSurah && (
        <Link className={styles.resume}
          to={position.page ? mushafPath(lastChapter, position.page, position.verseKey) : ayahPath(position.verseKey)}>
          <BookOpen size={24} aria-hidden="true" />
          <span>
            <strong>{t('Продолжить чтение')}</strong>
            {lastChapter}. {t(lastSurah.russian)} · {position.page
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
            const playing = trackId(track) === currentId && player.status === 'playing'
            const queued = queuedTracks.has(trackId(track))
            return (
              <li key={surah.id} className={styles.row}>
                <SurahCard {...surah} />
                <div className={styles.actions}>
                  <button onClick={() => player.toggleTrack(track)}
                    aria-label={`${t(playing ? 'Пауза' : 'Слушать суру целиком')} · ${surah.translated_name.name}`}>
                    {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                  </button>
                  <button onClick={() => player.add(track)} disabled={queued}
                    aria-label={`${t(queued ? 'В очереди' : 'В очередь')} · ${surah.translated_name.name}`}>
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
