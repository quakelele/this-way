import { useState } from 'react'
import { ConfigProvider, Drawer } from 'antd'
import { Bookmark, Check, ChevronRight, Globe, Heart, Moon, Search, SlidersHorizontal } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { setLanguage, setLanguageFromHeader } from 'app/store/slice/languageSlice'
import { toggleTheme } from 'app/store/slice/themeSlice'
import type { RootState } from 'app/store/store'
import { DEFAULT_RECITER, READER_RECITER_KEY } from 'features/QuranPlayer/model/playerContext'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { ReaderSettings } from 'features/QuranReader/ui/ReaderControls/ReaderSettings'
import { CoffeeButton } from 'features/Support/ui/CoffeeButton'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ROUTE } from 'shared/lib/constants'
import styles from './MorePage.module.scss'

const LANGUAGES = [{ value: 'ru', label: 'Русский' }, { value: 'az', label: 'Azərbaycan' }]

/** The rest of the menu of phones and tablets: what has no tab of its own. */
export const MorePage = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const language = useSelector((state: RootState) => state.language.lang)
  const mode = useSelector((state: RootState) => state.theme.mode)
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const [sheet, setSheet] = useState<'language' | 'theme' | 'settings' | null>(null)
  const [reciter, setReciter] = useStoredState(READER_RECITER_KEY, DEFAULT_RECITER)
  const [showTranscription, setShowTranscription] = useStoredState('quran-show-transcription', false)
  const textSize = useTextSize()

  const close = () => setSheet(null)
  const languageLabel = LANGUAGES.find(item => item.value === language.localLanguage)?.label
  const arrow = <ChevronRight className={styles.arrow} size={18} aria-hidden="true" />
  const choice = (label: string, selected: boolean, onSelect: () => void, lang?: string) => (
    <button key={label} type="button" lang={lang} aria-pressed={selected} onClick={() => { onSelect(); close() }}>
      {label} {selected && <Check size={20} aria-hidden="true" />}
    </button>
  )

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
        <button type="button" className={styles.row} aria-haspopup="dialog" onClick={() => setSheet('language')}>
          <Globe size={20} aria-hidden="true" /> <span>{t('Язык')}</span> <small>{languageLabel}</small> {arrow}
        </button>
        <button type="button" className={styles.row} aria-haspopup="dialog" onClick={() => setSheet('theme')}>
          <Moon size={20} aria-hidden="true" /> <span>{t('Тема')}</span>
          <small>{t(mode === 'light' ? 'Светлая' : 'Тёмная')}</small> {arrow}
        </button>
        <button type="button" className={styles.row} aria-haspopup="dialog" onClick={() => setSheet('settings')}>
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
        <Drawer title={t('Язык')} placement="bottom" height="auto" rootClassName={styles.sheet}
          open={sheet === 'language'} onClose={close} destroyOnHidden>
          <div className={styles.choices}>
            {LANGUAGES.map(({ value, label }) => choice(label, value === language.localLanguage,
              () => dispatch(setLanguageFromHeader(value)), value))}
          </div>
        </Drawer>
        <Drawer title={t('Тема')} placement="bottom" height="auto" rootClassName={styles.sheet}
          open={sheet === 'theme'} onClose={close} destroyOnHidden>
          <div className={styles.choices}>
            {choice(t('Светлая'), mode === 'light', () => { if (mode !== 'light') dispatch(toggleTheme()) })}
            {choice(t('Тёмная'), mode === 'dark', () => { if (mode !== 'dark') dispatch(toggleTheme()) })}
          </div>
        </Drawer>
        <Drawer title={t('Настройки чтения')} placement="bottom" height="min(94dvh, 54rem)" rootClassName={styles.sheet}
          styles={{ body: { padding: 0, overflow: 'hidden' } }}
          open={sheet === 'settings'} onClose={close} destroyOnHidden>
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
