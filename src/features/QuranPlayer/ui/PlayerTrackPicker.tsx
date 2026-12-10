import { useState } from 'react'
import { ConfigProvider, Select, theme } from 'antd'
import { Heart, ListPlus, Play } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { reciters } from 'features/QuranReader/constants/reciters'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useTranslation } from 'shared/hooks/useTranslation'
import { readReaderReciter, trackTitle, useQuranPlayer } from '../model/playerContext'
import type { QuranTrack } from '../model/playerContext'
import styles from './QuranPlayer.module.scss'

type SurahTrack = Extract<QuranTrack, { kind: 'surah' }>

export const PlayerTrackPicker = () => {
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const current = player.current
  const [chapterId, setChapterId] = useState(() => current?.kind === 'surah' ? current.chapterId :
    current?.kind === 'ayah' ? Number(current.verseKey.split(':')[0]) : 2)
  const [verse, setVerse] = useState(() => current?.kind === 'ayah' ? Number(current.verseKey.split(':')[1]) : 1)
  const [reciter, setReciter] = useState(() => current && current.kind !== 'word' ? current.reciter : readReaderReciter())
  const [favorites, setFavorites] = useStoredState<SurahTrack[]>('quran-favorite-surahs', [])
  const saved = Array.isArray(favorites) ? favorites : []
  const lang = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { currentData, isError, refetch } = useGetSurahListByLanguageQuery({ localLanguage: lang })
  const verseCount = currentData?.chapters.find(chapter => chapter.id === chapterId)?.verses_count
  const track: SurahTrack = { kind: 'surah', chapterId, reciter }
  const isFavorite = saved.some(item => item.chapterId === chapterId)

  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: { colorPrimary: '#3bddaa' } }}>
      <section className={styles.picker} aria-label={t('Выбрать суру и аят')}>
        <div className={styles.fields}>
          <div>
            <label htmlFor="player-chapter">{t('Сура')}</label>
            <Select id="player-chapter" showSearch optionFilterProp="label" value={chapterId}
              onChange={value => { setChapterId(value); setVerse(1) }}
              options={surahOptions.map(item => ({
                value: item.value,
                label: `${item.value}. ${item.value === 2 ? `${t('Аль-Бакара')} · ${t(item.label.russian)}` : t(item.label.russian)}`,
              }))} />
          </div>
          <div>
            <label htmlFor="player-verse">{t('Аят')}</label>
            <Select id="player-verse" showSearch optionFilterProp="label" value={verse}
              disabled={!verseCount} onChange={setVerse}
              options={Array.from({ length: verseCount ?? 1 }, (_, index) => ({
                value: index + 1, label: String(index + 1),
              }))} />
          </div>
          <div>
            <label htmlFor="player-reciter">{t('Чтец')}</label>
            <Select id="player-reciter" value={reciter} onChange={setReciter}
              options={reciters.map(item => ({ value: item.value, label: t(item.label) }))} />
          </div>
        </div>
        {isError && <button type="button" className={styles.pill} onClick={() => void refetch()}>{t('Повторить')}</button>}
        <div className={styles.pickerActions}>
          <button type="button" className={styles.pill} onClick={() => player.playChapterFrom(chapterId, reciter, verse)}>
            <Play size={16} aria-hidden="true" /> {t('Играть с аята')} {verse}
          </button>
          <button type="button" className={styles.pill} onClick={() => player.add(track)}>
            <ListPlus size={17} aria-hidden="true" /> {t('Суру в очередь')}
          </button>
          <button type="button" className={styles.pill} aria-pressed={isFavorite}
            onClick={() => setFavorites(isFavorite ? saved.filter(item => item.chapterId !== chapterId) : [...saved, track])}>
            <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
            {t(isFavorite ? 'В избранном' : 'В избранное')}
          </button>
        </div>
      </section>
      {saved.length > 0 && (
        <section className={styles.saved}>
          <h3>{t('Избранные суры')}</h3>
          <ul className={styles.queue}>
            {saved.map(item => (
              <li key={item.chapterId}>
                <button type="button" className={styles.queueTrack}
                  onClick={() => player.playChapterFrom(item.chapterId, item.reciter)}>
                  <Play size={16} aria-hidden="true" /> <span>{trackTitle(item, t)}</span>
                </button>
                <button type="button" className={styles.icon} aria-label={`${t('В очередь')} · ${trackTitle(item, t)}`}
                  onClick={() => player.add(item)}><ListPlus size={17} aria-hidden="true" /></button>
                <button type="button" className={styles.icon} aria-label={`${t('Удалить из избранного')} · ${trackTitle(item, t)}`}
                  onClick={() => setFavorites(saved.filter(favorite => favorite.chapterId !== item.chapterId))}>
                  <Heart size={17} fill="currentColor" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ConfigProvider>
  )
}
