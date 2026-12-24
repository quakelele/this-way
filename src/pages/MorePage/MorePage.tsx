import { useState } from 'react'
import { ConfigProvider, Drawer } from 'antd'
import { Bookmark, ChevronRight, Globe, Heart, Moon, Search, SlidersHorizontal, Sun } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { setLanguage, setLanguageFromHeader } from 'app/store/slice/languageSlice'
import { toggleTheme } from 'app/store/slice/themeSlice'
import type { RootState } from 'app/store/store'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { LANGUAGES, otherLanguage } from 'features/ChangeLanguage/lib/languages'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { ReaderSettings } from 'features/QuranReader/ui/ReaderControls/ReaderSettings'
import { CoffeeButton } from 'features/Support/ui/CoffeeButton'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ROUTE } from 'shared/lib/constants'
import styles from './MorePage.module.scss'

/** The rest of the menu of phones and tablets: what has no tab of its own. */
export const MorePage = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const language = useSelector((state: RootState) => state.language.lang)
  const mode = useSelector((state: RootState) => state.theme.mode)
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { voice: reciter, setReciter } = useQuranPlayer()
  const [showTranscription, setShowTranscription] = useStoredState('quran-show-transcription', false)
  const textSize = useTextSize()

  const close = () => setSettingsOpen(false)
  useBackToClose(settingsOpen, close)
  const arrow = <ChevronRight className={styles.arrow} size={18} aria-hidden="true" />

  return (
    <main className={styles.page} data-reading-page>
      <h1>{t('Ещё')}</h1>

      <div className={styles.group}>
        <Link className={styles.row} to={`/${ROUTE.SEARCH}`}>
          <Search size={20} aria-hidden="true" /> <span>{t('Поиск')}</span> {arrow}
        </Link>
        <Link className={styles.row} to={`/${ROUTE.BOOKMARK}`}>
          <Bookmark size={20} aria-hidden="true" /> <span>{t('Закладки')}</span> {arrow}
        </Link>
        <Link className={styles.row} to={`/${ROUTE.NAMES}`}>
          <b aria-hidden="true">99</b> <span>{t('Имена Аллаха')}</span> {arrow}
        </Link>
      </div>

      <div className={styles.group}>
        <button type="button" className={styles.row} onClick={() => dispatch(setLanguageFromHeader(otherLanguage(language.localLanguage)))}>
          <Globe size={20} aria-hidden="true" /> <span>{t('Язык')}</span>
          <small aria-live="polite">{LANGUAGES[language.localLanguage === 'az' ? 'az' : 'ru']}</small>
        </button>
        <button type="button" className={styles.row} onClick={() => dispatch(toggleTheme())}>
          {mode === 'light' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />} <span>{t('Тема')}</span>
          <small aria-live="polite">{t(mode === 'light' ? 'Светлая' : 'Тёмная')}</small>
        </button>
        <button type="button" className={styles.row} aria-haspopup="dialog" onClick={() => setSettingsOpen(true)}>
          <SlidersHorizontal size={20} aria-hidden="true" /> <span>{t('Настройки чтения')}</span> {arrow}
        </button>
      </div>

      <div className={styles.group}>
        <CoffeeButton className={styles.row}>
          <Heart size={20} aria-hidden="true" /> <span>{t('Поддержать проект')}</span> {arrow}
        </CoffeeButton>
      </div>

      <figure className={styles.ayah}>
        <blockquote lang="ar" dir="rtl">ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ</blockquote>
        <figcaption>1:2</figcaption>
      </figure>

      <ConfigProvider theme={antdTheme}>
        <Drawer title={t('Настройки чтения')} placement="bottom" height="min(94dvh, 54rem)" rootClassName={styles.sheet}
          styles={{ body: { padding: 0, overflow: 'hidden' } }}
          open={settingsOpen} onClose={close} destroyOnHidden>
          <ReaderSettings textSize={textSize} language={language} reciter={reciter}
            showTranscription={showTranscription} translationOnly={false}
            onReciterChange={setReciter} onShowTranscriptionChange={setShowTranscription}
            onTranslationChange={value => dispatch(setLanguage({ translationLanguage: value }))}
            onTajweedChange={value => dispatch(setLanguage({ isTajweedEnabled: value }))}
            onShowTranslationChange={value => dispatch(setLanguage({ isVisibleTrans: value }))} />
        </Drawer>
      </ConfigProvider>
    </main>
  )
}
