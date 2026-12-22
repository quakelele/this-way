import { ConfigProvider, Select } from 'antd'
import { ArrowUpRight, Headphones, LoaderCircle, Pause, Play, Repeat2, SkipBack, SkipForward, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { readReaderReciter, READER_RECITER_KEY, trackId, useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { PlayerProgress } from 'features/QuranPlayer/ui/PlayerProgress'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { reciters } from 'features/QuranReader/constants/reciters'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './HomeListening.module.scss'

export const HomeListening = () => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffae55' })
  const [chapterId, setChapterId] = useStoredState('quran-home-chapter', 2)
  const [reciter, setReciter] = useStoredState(READER_RECITER_KEY, readReaderReciter())
  const player = useQuranPlayer()
  const language = useSelector((state: RootState) => state.language.lang)
  const translation = optionsQuranReader.find(option => option.value === language.translationLanguage) ?? optionsQuranReader[0]
  const chapter = surahOptions[chapterId - 1] ?? surahOptions[1]
  const sequenceVerse = player.chapterSequence?.chapterId === chapter.value &&
    player.current?.kind === 'ayah' && player.current.verseKey.startsWith(`${chapter.value}:`)
    ? player.current.verseKey : undefined
  const isSelectedSequence = Boolean(sequenceVerse && player.chapterSequence?.reciter === reciter)
  const verseKey = sequenceVerse ?? `${chapter.value}:1`
  const { currentData, isError, refetch } = useGetVerseQuery({ verseKey, translation: translation.value })
  const verse = currentData?.verse
  const playing = isSelectedSequence && player.status === 'playing'
  const loading = isSelectedSequence && player.status === 'loading'
  const audioError = isSelectedSequence && player.status === 'error'
  const Icon = loading ? LoaderCircle : playing ? Pause : Play
  const chapterLabel = chapter.value === 2 ? t('Аль-Бакара') : t(chapter.label.russian)
  const activeId = player.current ? trackId(player.current) : null
  const activeIndex = player.queue.findIndex(item => trackId(item) === activeId)
  const toggle = () => {
    if (isSelectedSequence) player.toggle()
    else player.playChapterFrom(chapter.value, reciter, sequenceVerse ? Number(sequenceVerse.split(':')[1]) : 1)
  }

  return (
    <ConfigProvider theme={antdTheme}>
      <section ref={player.setMainPlayerElement} className={styles.panel} aria-labelledby="home-listening-title">
        <div className={styles.banner}>
          <h2 id="home-listening-title"><Headphones size={25} aria-hidden="true" /> {t('Слушать Коран')}</h2>
          <span lang="ar" dir="rtl">{chapter.label.arabic}</span>
        </div>
        <div className={styles.body}>
          <div className={styles.options}>
            <div className={styles.option}>
              <label htmlFor="home-listening-surah">{t('Сура')}</label>
              <Select id="home-listening-surah" size="large" value={chapter.value} onChange={setChapterId}
                showSearch optionFilterProp="label" options={surahOptions.map(option => ({
                  value: option.value,
                  label: `${option.value}. ${option.value === 2 ? t('Аль-Бакара') : t(option.label.russian)}`,
                }))} />
            </div>
            <div className={styles.option}>
              <label htmlFor="home-listening-reciter">{t('Чтец')}</label>
              <Select id="home-listening-reciter" size="large" value={reciter} onChange={setReciter}
                options={reciters.map(option => ({ value: option.value, label: t(option.label) }))} />
            </div>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.play} aria-busy={loading} disabled={loading}
              onClick={toggle}>
              <Icon size={18} className={loading ? styles.spin : undefined} aria-hidden="true" />
              {t(loading ? 'Загрузка' : playing ? 'Пауза' : audioError ? 'Повторить' : 'Воспроизвести')}
            </button>
            <Link className={styles.open} to={`/${chapter.value}#ayah-${verseKey}`}>
              {t('Открыть в суре')} <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <button type="button" className={styles.settings} aria-label={t('Аудиоплеер')}
              onClick={() => player.setExpanded(true)}><SlidersHorizontal size={20} aria-hidden="true" /></button>
          </div>
          {audioError && <p className={styles.error} role="alert">{t('Не удалось воспроизвести аудио')}</p>}

          <article className={styles.verse} aria-label={`${t('Аят')} ${verseKey}`}>
            <div className={styles.verseLabel}>{chapterLabel} <span>{verseKey}</span></div>
            {verse ? (
              <div key={verseKey} className={styles.verseReading} tabIndex={0}>
                <p className={styles.arabic} lang="ar" dir="rtl">{verse.text_uthmani}</p>
                {verse.translations?.map(item => (
                  <p key={item.id} className={styles.translation} lang={translation.localLanguage}>{stripHtml(item.text)}</p>
                ))}
              </div>
            ) : isError ? (
              <div className={styles.error} role="alert">
                {t('Не удалось загрузить аяты')}{' '}
                <button type="button" className={styles.open} onClick={() => void refetch()}>{t('Повторить')}</button>
              </div>
            ) : (
              <p className={styles.pending} role="status">{t('Загрузка аятов')}…</p>
            )}
            {isSelectedSequence && (
              <>
                <PlayerProgress />
                <div className={styles.transport}>
                  <button type="button" aria-label={t('Предыдущая запись')} disabled={activeIndex <= 0}
                    onClick={() => player.step(-1)}><SkipBack size={19} aria-hidden="true" /></button>
                  <button type="button" className={styles.roundPlay} disabled={loading}
                    aria-label={t(playing ? 'Пауза' : 'Воспроизвести')} onClick={toggle}><Icon size={20} aria-hidden="true" /></button>
                  <button type="button" aria-label={t('Следующая запись')} disabled={activeIndex >= player.queue.length - 1}
                    onClick={() => player.step(1)}><SkipForward size={19} aria-hidden="true" /></button>
                  <button type="button" aria-label={t('Повтор записи')} aria-pressed={player.repeat}
                    onClick={() => player.setRepeat(!player.repeat)}><Repeat2 size={20} aria-hidden="true" /></button>
                </div>
              </>
            )}
          </article>
        </div>
      </section>
    </ConfigProvider>
  )
}
