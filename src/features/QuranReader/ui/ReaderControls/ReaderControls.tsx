import { ConfigProvider, Drawer, Select, Slider, Switch } from 'antd'
import { ArrowLeft, BookOpen, ChevronDown, Hash, List, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStoredState } from 'shared/hooks/useStoredState'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ROUTE } from 'shared/lib/constants'
import type { Language } from 'app/store/slice/languageSlice'
import { surahOptions } from '../../constants/surahs'
import { reciters } from '../../constants/reciters'
import { ARABIC_SCALE } from '../../hooks/useArabicScale'
import { optionsQuranReader } from '../../lib/optionsQuranReader'
import { ReaderJump } from './ReaderJump'
import styles from './ReaderControls.module.scss'

export type ReaderPanel = 'settings' | 'jump' | null

interface ReaderControlsProps {
  chapterId: number
  reciter: string
  panel: ReaderPanel
  language: Language
  showTranscription: boolean
  showMushaf: boolean
  arabicScale: number
  onPanelChange: (value: ReaderPanel) => void
  onViewChange: (mushaf: boolean) => void
  onJump: (chapterId: number, verse: number) => Promise<boolean>
  onPageJump: (page: number) => void
  onArabicScaleChange: (value: number) => void
  onReciterChange: (value: string) => void
  onTranslationChange: (value: number) => void
  onTajweedChange: (value: boolean) => void
  onShowTranslationChange: (value: boolean) => void
  onShowTranscriptionChange: (value: boolean) => void
}

export const ReaderControls = ({
  chapterId, reciter, panel, language, showTranscription, showMushaf, arabicScale, onPanelChange, onViewChange,
  onJump, onPageJump, onArabicScaleChange, onReciterChange, onTranslationChange, onTajweedChange,
  onShowTranslationChange, onShowTranscriptionChange,
}: ReaderControlsProps) => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const [hintSeen, setHintSeen] = useStoredState('reader-hint-seen', false)
  const surah = surahOptions[chapterId - 1]?.label
  const surahName = surah ? t(surah.russian) : ''
  const showTranslation = !!language.isVisibleTrans

  return (
    <div className={styles.toolbar} data-reader-toolbar>
      <Link className={styles.action} to={`/${ROUTE.READER}`} aria-label={t('Все суры')}>
        <ArrowLeft size={19} aria-hidden="true" />
        <span>{t('Все суры')}</span>
      </Link>
      <h1 className={styles.title}>
        <button type="button" onClick={() => onPanelChange('jump')} aria-haspopup="dialog">
          <strong>{chapterId}. {surahName} <ChevronDown size={15} aria-hidden="true" /></strong>
          {surah && <span lang="ar" dir="rtl">{surah.arabic}</span>}
        </button>
      </h1>
      <div className={styles.navigation}>
        <div className={styles.viewModes} role="group" aria-label={t('Режим чтения')}>
          <button type="button" aria-pressed={!showMushaf} onClick={() => onViewChange(false)}>
            <List size={17} aria-hidden="true" /> {t('Аяты')}
          </button>
          <button type="button" aria-pressed={showMushaf} onClick={() => onViewChange(true)}>
            <BookOpen size={17} aria-hidden="true" /> {t('Мусхаф')}
          </button>
        </div>
        <button type="button" className={styles.jumpButton} aria-haspopup="dialog" aria-label={t('Перейти к аяту')}
          title={t('Перейти к аяту')} onClick={() => onPanelChange('jump')}>
          <Hash size={17} aria-hidden="true" /> {t('Аят')}
        </button>
      </div>
      {/* The mushaf page has a fixed look, so none of the settings apply to it. */}
      <div className={styles.settings}>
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
        <Drawer title={t('Перейти к аяту')} placement="bottom" height="auto"
          onClose={() => onPanelChange(null)} open={panel === 'jump'} destroyOnHidden>
          <ReaderJump chapterId={chapterId} showMushaf={showMushaf} onJump={onJump} onPageJump={onPageJump} />
        </Drawer>
        <Drawer title={t('Настройки чтения')} placement="bottom" height="auto"
          onClose={() => onPanelChange(null)} open={panel === 'settings'} destroyOnHidden>
          <div className={styles.form}>
            <div className={styles.size}>
              <span id="reader-size">{t('Размер арабского текста')}</span>
              <div>
                <span lang="ar" aria-hidden="true">ع</span>
                <Slider {...ARABIC_SCALE} value={arabicScale} onChange={onArabicScaleChange}
                  ariaLabelledByForHandle="reader-size" tooltip={{ formatter: value => `${value}%` }} />
                <span lang="ar" aria-hidden="true">ع</span>
              </div>
            </div>
            <div className={styles.switches}>
              <label>{t('Перевод')}<Switch checked={showTranslation} onChange={onShowTranslationChange} /></label>
              {showTranslation && (
                <Select aria-label={t('Язык перевода')} size="large" options={optionsQuranReader}
                  value={language.translationLanguage} onChange={onTranslationChange} />
              )}
              <label>{t('Транскрипция')}<Switch checked={showTranscription} onChange={onShowTranscriptionChange} /></label>
              <label>{t('Таджвид')}<Switch checked={language.isTajweedEnabled} onChange={onTajweedChange} /></label>
            </div>
            <div className={styles.field}>
              <label htmlFor="reader-reciter">{t('Чтец')}</label>
              <Select id="reader-reciter" size="large" value={reciter} onChange={onReciterChange}
                options={reciters.map(option => ({ ...option, label: t(option.label) }))} />
            </div>
          </div>
        </Drawer>
      </ConfigProvider>
    </div>
  )
}
