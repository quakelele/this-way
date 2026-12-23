import { useState } from 'react'
import { ConfigProvider, Select } from 'antd'
import { LoaderCircle, Pause, Play } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import eveningCover from 'assets/prayer-twilight.webp'
import morningCover from 'assets/prayer-morning.webp'
import { useListening } from 'features/QuranPlayer/model/useListening'
import { reciters } from 'features/QuranReader/constants/reciters'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { filterSurahs } from 'features/SurahList/lib/filterSurahs'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useTranslation } from 'shared/hooks/useTranslation'
import { PlayingBars } from 'shared/ui/PlayingBars/PlayingBars'
import { StickySearch } from 'shared/ui/StickySearch/StickySearch'
import styles from './ListenList.module.scss'

/** The listening page of phones and tablets: go on from the last ayah, or choose a surah. */
export const ListenList = () => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const isLight = useSelector((state: RootState) => state.theme.mode) === 'light'
  const { currentData, isError, refetch } = useGetSurahListByLanguageQuery({ localLanguage })
  const [search, setSearch] = useState('')
  const {
    player, reciter, live, status, playing, chapterId, verse, count, started, toggle, onReciterChange,
  } = useListening()
  const Icon = status === 'loading' ? LoaderCircle : playing ? Pause : Play
  const iconClass = status === 'loading' ? styles.spin : undefined
  const chapters = filterSurahs(currentData?.chapters, search)

  return (
    <main className={styles.page} data-reading-page>
      <header className={styles.header}>
        <h1>{t('Слушать')}</h1>
        <ConfigProvider theme={antdTheme}>
          <div className={styles.reciter}>
            <label htmlFor="listen-reciter">{t('Чтец')}</label>
            <Select id="listen-reciter" variant="borderless" popupMatchSelectWidth={false} placement="bottomRight"
              value={reciter} onChange={onReciterChange}
              options={reciters.map(option => ({ value: option.value, label: t(option.label) }))} />
          </div>
        </ConfigProvider>
      </header>

      {/* While it is on the screen, the strip of the player is not needed. */}
      <section className={styles.resume} ref={live ? player.setMainPlayerElement : undefined}>
        <button type="button" className={styles.open} aria-haspopup="dialog" onClick={() => player.setExpanded(true)}>
          <img src={isLight ? morningCover : eveningCover} alt="" />
          <span>
            <small>{t(playing ? 'Сейчас звучит' : started ? 'Продолжить' : 'Слушать Коран')}</small>
            <strong>{t(surahOptions[chapterId - 1].label.russian)}</strong>
            <small role={status === 'error' ? 'alert' : undefined}>
              {status === 'error' ? t('Не удалось воспроизвести аудио') : `${t('Аят')} ${verse} ${t('из')} ${count}`}
            </small>
          </span>
        </button>
        <button type="button" className={styles.play} disabled={status === 'loading'} onClick={toggle}
          aria-label={t(playing ? 'Пауза' : 'Воспроизвести')}>
          <Icon size={24} fill={status === 'loading' ? 'none' : 'currentColor'} className={iconClass} aria-hidden="true" />
        </button>
        <i aria-hidden="true"><i style={{ width: `${verse / count * 100}%` }} /></i>
      </section>

      <StickySearch label={t('Какую суру включить?')} value={search} onChange={setSearch} />

      {chapters?.length ? (
        <ul className={styles.list}>
          {chapters.map(surah => {
            const current = started && surah.id === chapterId
            const RowIcon = current ? Icon : Play
            return (
              <li key={surah.id}>
                <button type="button" className={styles.row} data-current={current || undefined}
                  disabled={current && status === 'loading'}
                  onClick={() => current ? toggle() : player.playChapterFrom(surah.id, reciter)}>
                  <span className={styles.number}>{current && playing ? <PlayingBars /> : surah.id}</span>
                  <span className={styles.name}>
                    <strong>{t(surahOptions[surah.id - 1].label.russian)}</strong>
                    <small>
                      {current ? `${t(playing ? 'Звучит аят' : 'Остановились на аяте')} ${verse}`
                        : `${surah.verses_count} ${t('аятов')}`}
                    </small>
                  </span>
                  <span className={styles.arabic} lang="ar" dir="rtl">{surah.name_arabic}</span>
                  <RowIcon size={18} className={current ? iconClass : undefined} role="img"
                    aria-label={t(current && playing ? 'Пауза' : 'Воспроизвести')} />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className={styles.status} role={isError ? 'alert' : 'status'}>
          <p>{t(isError ? 'Не удалось загрузить список сур' : currentData ? 'Суры не найдены' : 'Загрузка')}</p>
          {isError && <button type="button" onClick={() => void refetch()}>{t('Повторить')}</button>}
        </div>
      )}
    </main>
  )
}
