import { Checkbox, ConfigProvider, Drawer, Select, theme } from 'antd'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ROUTE } from 'shared/lib/constants'
import type { Language } from 'app/store/slice/languageSlice'
import { surahOptions } from '../../constants/surahs'
import { reciters } from '../../constants/reciters'
import { optionsQuranReader } from '../../lib/optionsQuranReader'
import styles from './ReaderControls.module.scss'

interface ReaderControlsProps {
  chapterId: number
  reciter: string
  open: boolean
  language: Language
  showTranscription: boolean
  showMushaf: boolean
  onOpenChange: (value: boolean) => void
  onChapterChange: (value: number) => void
  onReciterChange: (value: string) => void
  onTranslationChange: (value: number) => void
  onTajweedChange: (value: boolean) => void
  onShowTranslationChange: (value: boolean) => void
  onShowTranscriptionChange: (value: boolean) => void
}

export const ReaderControls = ({
  chapterId, reciter, open, language, showTranscription, showMushaf, onOpenChange,
  onChapterChange, onReciterChange, onTranslationChange, onTajweedChange,
  onShowTranslationChange, onShowTranscriptionChange,
}: ReaderControlsProps) => {
  const { t } = useTranslation()
  const surah = surahOptions[chapterId - 1]?.label
  const surahName = surah ? t(surah.russian) : ''

  return (
    <div className={styles.toolbar}>
      <Link className={styles.action} to={`/${ROUTE.READER}`} aria-label={t('Все суры')}>
        <ArrowLeft size={19} aria-hidden="true" />
        <span>{t('Все суры')}</span>
      </Link>
      <h1 className={styles.title}>
        {chapterId}. {surahName}
        {surah && <span lang="ar" dir="rtl">{surah.arabic}</span>}
      </h1>
      <button className={styles.action} onClick={() => onOpenChange(true)}
        aria-label={t('Настройки чтения')} aria-haspopup="dialog" aria-expanded={open}>
        <SlidersHorizontal size={19} aria-hidden="true" />
        <span>{t('Настройки')}</span>
      </button>

      <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: { colorPrimary: '#ffa54f', colorBgElevated: '#181b20' } }}>
        <Drawer
          title={t('Настройки чтения')} placement="bottom" height="auto"
          onClose={() => onOpenChange(false)} open={open} destroyOnHidden>
          <div className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="reader-surah">{t('Сура')}</label>
              <Select id="reader-surah" value={chapterId} onChange={onChapterChange} showSearch
                optionFilterProp="label" options={surahOptions.map(option => ({
                  value: option.value,
                  label: `${option.value}. ${t(option.label.russian)} (${option.label.arabic})`,
                }))} />
            </div>
            <div className={styles.field}>
              <label htmlFor="reader-translation">{t('Перевод')}</label>
              <Select id="reader-translation" options={optionsQuranReader}
                value={language.translationLanguage} onChange={onTranslationChange} disabled={showMushaf} />
            </div>
            <div className={styles.field}>
              <label htmlFor="reader-reciter">{t('Чтец')}</label>
              <Select id="reader-reciter" value={reciter} onChange={onReciterChange} disabled={showMushaf}
                options={reciters.map(option => ({ ...option, label: t(option.label) }))} />
            </div>
            <div className={styles.options}>
              <Checkbox checked={!!language.isVisibleTrans} disabled={showMushaf}
                onChange={event => onShowTranslationChange(event.target.checked)}>{t('Показывать перевод')}</Checkbox>
              <Checkbox checked={showTranscription} disabled={showMushaf}
                onChange={event => onShowTranscriptionChange(event.target.checked)}>{t('Показывать транскрипцию')}</Checkbox>
              <Checkbox checked={language.isTajweedEnabled} disabled={showMushaf}
                onChange={event => onTajweedChange(event.target.checked)}>{t('Таджвид')}</Checkbox>
            </div>
          </div>
        </Drawer>
      </ConfigProvider>
    </div>
  )
}
