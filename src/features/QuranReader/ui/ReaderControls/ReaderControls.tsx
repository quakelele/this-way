import { useEffect, useRef } from 'react'
import { ConfigProvider, Drawer } from 'antd'
import { ArrowLeft, BookOpen, ChevronDown, Languages, List, SlidersHorizontal } from 'lucide-react'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { surahMeta } from 'features/SurahList/lib/surahMeta'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ROUTE } from 'shared/lib/constants'
import { surahOptions } from '../../constants/surahs'
import { ReaderJump } from './ReaderJump'
import { SectionLink } from 'shared/ui/SectionLink/SectionLink'
import { SlidingThumb } from 'shared/ui/SlidingThumb/SlidingThumb'
import { ReaderSettings } from './ReaderSettings'
import type { ReaderSettingsProps } from './ReaderSettings'
import styles from './ReaderControls.module.scss'

export type ReaderPanel = 'settings' | 'jump' | null
export type ReaderView = 'ayahs' | 'mushaf' | 'translation'

const VIEWS = [
  { view: 'mushaf', label: 'Мусхаф', Icon: BookOpen },
  { view: 'ayahs', label: 'Аяты', Icon: List },
  { view: 'translation', label: 'Перевод', Icon: Languages },
] as const

interface ReaderControlsProps {
  chapterId: number
  panel: ReaderPanel
  view: ReaderView
  settings: ReaderSettingsProps
  onPanelChange: (value: ReaderPanel) => void
  onViewChange: (view: ReaderView) => void
  onJump: (chapterId: number, verse: number) => Promise<boolean>
  onPageJump: (page: number) => void
}

export const ReaderControls = ({
  chapterId, panel, view, settings, onPanelChange, onViewChange, onJump, onPageJump,
}: ReaderControlsProps) => {
  const { t } = useTranslation()
  useBackToClose(!!panel, () => onPanelChange(null))
  const showMushaf = view === 'mushaf'
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const [hintSeen, setHintSeen] = useStoredState('reader-hint-seen', false)
  const surah = surahOptions[chapterId - 1]?.label
  const localLanguage = settings.language.localLanguage
  const { currentData: catalog } = useGetSurahListByLanguageQuery({ localLanguage })
  const info = catalog?.chapters[chapterId - 1]
  const titleWords = (surah ? t(surah.russian) : '').split(' ')

  const toolbar = useRef<HTMLDivElement>(null)

  // On phones the mini player and the end of the page make room for the toolbar.
  useEffect(() => {
    const element = toolbar.current
    if (!element) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--reader-toolbar-h', `${element.offsetHeight}px`))
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--reader-toolbar-h')
    }
  }, [])

  return (
    <div className={styles.toolbar} ref={toolbar} data-reader-toolbar>
      <SectionLink className={`${styles.action} ${styles.back}`} to={`/${ROUTE.READER}`} aria-label={t('Все суры')}>
        <ArrowLeft size={19} aria-hidden="true" />
        <span>{t('Все суры')}</span>
      </SectionLink>
      <h1 className={styles.title}>
        <button type="button" onClick={() => onPanelChange('jump')} aria-haspopup="dialog" title={t('Перейти к аяту')}>
          <strong data-long={titleWords.join(' ').length > 18 || undefined}>
            <span className={styles.number}>{chapterId}.</span> {titleWords.slice(0, -1).join(' ')}{' '}
            <span className={styles.titleEnd}>{titleWords[titleWords.length - 1]} <ChevronDown size={15} aria-hidden="true" /></span>
          </strong>
          {surah && <span lang="ar" dir="rtl">{surah.arabic}</span>}
          {info && <small>{surahMeta(info, t)}</small>}
        </button>
      </h1>
      <div className={styles.navigation}>
        <div className={styles.viewModes} role="group" aria-label={t('Режим чтения')}>
          <SlidingThumb name="reader-view" className={styles.thumb} />
          {VIEWS.map(({ view: item, label, Icon }) => (
            <button key={item} type="button" aria-pressed={view === item} onClick={() => onViewChange(item)}>
              <Icon size={17} aria-hidden="true" /> {t(label)}
            </button>
          ))}
        </div>
      </div>
      {/* The mushaf page has a fixed look, so none of the settings apply to it. */}
      <div className={styles.settings}>
        {showMushaf && (
          <div className={`${styles.action} ${styles.placeholder}`} aria-hidden="true">
            <SlidersHorizontal size={19} />
            <span>{t('Настройки')}</span>
          </div>
        )}
        {!showMushaf && (
          <button className={styles.action} data-hint={!hintSeen || undefined}
            onClick={() => { setHintSeen(true); onPanelChange('settings') }}
            aria-label={t('Настройки чтения')} aria-haspopup="dialog" aria-expanded={panel === 'settings'}>
            <SlidersHorizontal size={19} aria-hidden="true" />
            <span>{t('Настройки')}</span>
          </button>
        )}
        {!showMushaf && !hintSeen && (
          <div className={styles.hint} role="note">
            <p>{t('Здесь перевод, таджвид, чтец и размер текста. А если нажать на слово в аяте, оно прозвучит')}</p>
            <button type="button" onClick={() => setHintSeen(true)}>{t('Понятно')}</button>
          </div>
        )}
      </div>

      <ConfigProvider theme={antdTheme}>
        <Drawer title={t('Перейти к аяту')} placement="bottom" height="auto" rootClassName={styles.sheet}
          onClose={() => onPanelChange(null)} open={panel === 'jump'} destroyOnHidden>
          <ReaderJump chapterId={chapterId} showMushaf={showMushaf} onJump={onJump} onPageJump={onPageJump} />
        </Drawer>
        {/* The few settings of the translation do not fill the screen. The full list keeps its height,
            so the switches stay in place when they hide other rows. */}
        <Drawer title={t('Настройки чтения')} placement="bottom"
          height={settings.translationOnly ? 'auto' : 'min(94dvh, 54rem)'}
          rootClassName={styles.sheet} styles={{ body: { padding: 0, overflow: 'hidden' } }}
          onClose={() => onPanelChange(null)} open={panel === 'settings'} destroyOnHidden>
          <ReaderSettings {...settings} />
        </Drawer>
      </ConfigProvider>
    </div>
  )
}
