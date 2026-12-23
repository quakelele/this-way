import { useId } from 'react'
import type { ReactNode } from 'react'
import { Select, Switch } from 'antd'
import { Minus, Plus } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import type { Language } from 'app/store/slice/languageSlice'
import { toggleTheme } from 'app/store/slice/themeSlice'
import type { RootState } from 'app/store/store'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { RenderTajweed } from 'entities/AyahCard/ui/RenderTajweed/RenderTajweed'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetTransliterationQuery, useGetVerseQuery } from '../../api/quranApi'
import { reciters } from '../../constants/reciters'
import { ARABIC_SIZE, TRANSLATION_SIZE } from '../../hooks/useTextSize'
import type { TextSize } from '../../hooks/useTextSize'
import { optionsQuranReader } from '../../lib/optionsQuranReader'
import { PAGE_STYLES } from '../../lib/pageStyles'
import type { PageStyle } from '../../lib/pageStyles'
import styles from './ReaderSettings.module.scss'

export interface ReaderSettingsProps {
  textSize: TextSize
  language: Language
  showTranscription: boolean
  /** Only the translation is on the screen, so the settings of the Arabic text are of no use. */
  translationOnly: boolean
  /** The look of the pages of the translation. It is chosen where they are seen. */
  pageStyle?: PageStyle
  onPageStyleChange?: (value: PageStyle) => void
  reciter: string
  onReciterChange: (value: string) => void
  onTranslationChange: (value: number) => void
  onTajweedChange: (value: boolean) => void
  onShowTranslationChange: (value: boolean) => void
  onShowTranscriptionChange: (value: boolean) => void
}

// A short ayah as quran.com gives it: it fits in one line at any size.
const SAMPLE_KEY = '1:3'
const SAMPLE = 'ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
const SAMPLE_TAJWEED = 'ٱ<tajweed class=laam_shamsiyah>ل</tajweed>رَّحْمَ<tajweed class=madda_normal>ـٰ</tajweed>نِ ' +
  '<tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>رَّح<tajweed class=madda_permissible>ِي</tajweed>مِ'

const Group = ({ title, children }: { title: string; children: ReactNode }) => {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      <div className={styles.group}>{children}</div>
    </section>
  )
}

interface SizeRowProps {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  onChange: (value: number) => void
}

/** Two large buttons: they are easier to hit than the handle of a slider. */
const SizeRow = ({ label, value, range, onChange }: SizeRowProps) => {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div className={styles.row} role="group" aria-labelledby={id}>
      <span id={id}>{label}</span>
      <div className={styles.stepper}>
        <button type="button" aria-label={`${t('Уменьшить')} · ${label}`} disabled={value <= range.min}
          onClick={() => onChange(Math.max(range.min, value - range.step))}>
          <Minus size={20} aria-hidden="true" />
        </button>
        <output aria-live="polite">{value}%</output>
        <button type="button" aria-label={`${t('Увеличить')} · ${label}`} disabled={value >= range.max}
          onClick={() => onChange(Math.min(range.max, value + range.step))}>
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

// Small drawings of the pages: two lines of text between the edges.
const PAGE_DRAWINGS: Record<PageStyle, ReactNode> = {
  frame: <path d="M6 4V40M9 4V40M55 4V40M58 4V40" />,
  medallions: <path d="M8 4V14M8 30V40M56 4V14M56 30V40M8 15.5 14.5 22 8 28.5 1.5 22ZM56 15.5 62.5 22 56 28.5 49.5 22Z" />,
  braces: <path d="M13 4C9 4 8 6 8 9V17C8 20 7 21 4 22 7 23 8 24 8 27V35C8 38 9 40 13 40M51 4C55 4 56 6 56 9V17C56 20 57 21 60 22 57 23 56 24 56 27V35C56 38 55 40 51 40" />,
}

export const ReaderSettings = ({
  textSize, language, showTranscription, translationOnly, pageStyle, onPageStyleChange, reciter, onReciterChange, onTranslationChange, onTajweedChange,
  onShowTranslationChange, onShowTranscriptionChange,
}: ReaderSettingsProps) => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const isDark = useSelector((state: RootState) => state.theme.mode) === 'dark'
  const { highlightWords, setHighlightWords } = useQuranPlayer()
  const showTranslation = translationOnly || !!language.isVisibleTrans
  const transcriptionVisible = showTranscription && !translationOnly
  const { data: transcription } = useGetTransliterationQuery(1, { skip: !transcriptionVisible })
  const { data } = useGetVerseQuery({ verseKey: SAMPLE_KEY, translation: language.translationLanguage })
  // The ayah ends with a comma, which looks like a mistake away from the next one.
  const sample = stripHtml(data?.verse.translations?.[0]?.text ?? '').trim().replace(/,$/, '')
  const sampleLocale = optionsQuranReader.find(option => option.value === language.translationLanguage)?.localLanguage

  return (
    <div className={styles.settings} style={textSize.style} data-short={translationOnly || undefined}>
      <div className={styles.sample} role="img" aria-label={t('Пример текста')}>
        {!translationOnly && (
          <p className={styles.arabic} lang="ar" dir="rtl">
            {language.isTajweedEnabled ? RenderTajweed(SAMPLE_TAJWEED) : SAMPLE}
          </p>
        )}
        {transcriptionVisible && transcription && <p className={styles.transcription}>{transcription[3]}</p>}
        {showTranslation && sample && <p className={styles.translation} data-only={translationOnly || undefined} lang={sampleLocale}>{sample}</p>}
      </div>

      <div className={styles.groups}>
        <div className={styles.group}>
          <label className={styles.row}>
            <span>{t('Тёмная тема')}</span>
            <Switch checked={isDark} onChange={() => dispatch(toggleTheme())} />
          </label>
        </div>

        {!translationOnly && <Group title={t('Арабский текст')}>
          <SizeRow label={t('Размер')} value={textSize.arabic} range={ARABIC_SIZE} onChange={textSize.setArabic} />
          <label className={styles.row}>
            <span>{t('Таджвид')}<small>{t('Правила чтения выделены цветом')}</small></span>
            <Switch checked={language.isTajweedEnabled} onChange={onTajweedChange} />
          </label>
        </Group>}

        <Group title={t(translationOnly ? 'Перевод' : 'Перевод и транскрипция')}>
          {!translationOnly && (
            <label className={styles.row}>
              <span>{t('Перевод')}</span>
              <Switch checked={showTranslation} onChange={onShowTranslationChange} />
            </label>
          )}
          {showTranslation && (
            <div className={styles.row}>
              <label htmlFor="reader-translation">{t('Язык')}</label>
              <Select id="reader-translation" variant="borderless" size="large" popupMatchSelectWidth={false}
                placement="bottomRight" options={optionsQuranReader}
                value={language.translationLanguage} onChange={onTranslationChange} />
            </div>
          )}
          {!translationOnly && (
            <label className={styles.row}>
              <span>{t('Транскрипция')}</span>
              <Switch checked={showTranscription} onChange={onShowTranscriptionChange} />
            </label>
          )}
          {(showTranslation || showTranscription) && (
            <SizeRow label={t('Размер')} value={textSize.translation} range={TRANSLATION_SIZE}
              onChange={textSize.setTranslation} />
          )}
        </Group>

        {translationOnly && pageStyle && (
          <Group title={t('Оформление страниц')}>
            <div className={styles.looks} role="group" aria-label={t('Оформление страниц')}>
              {PAGE_STYLES.map(({ value, label }) => (
                <button key={value} type="button" aria-pressed={value === pageStyle} onClick={() => onPageStyleChange?.(value)}>
                  <svg viewBox="0 0 64 44" aria-hidden="true">
                    {PAGE_DRAWINGS[value]}
                    <path className={styles.lines} d="M19 14H45M19 22H45M19 30H37" />
                  </svg>
                  {t(label)}
                </button>
              ))}
            </div>
          </Group>
        )}

        <Group title={t('Звук')}>
          <div className={styles.row}>
            <label htmlFor="reader-reciter">{t('Чтец')}</label>
            <Select id="reader-reciter" variant="borderless" size="large" popupMatchSelectWidth={false}
              placement="bottomRight" value={reciter} onChange={onReciterChange}
              options={reciters.map(option => ({ value: option.value, label: t(option.label) }))} />
          </div>
          {!translationOnly && (
            <label className={styles.row}>
              <span>{t('Подсвечивать слова')}<small>{t('Слово загорается, когда чтец его произносит')}</small></span>
              <Switch checked={highlightWords} onChange={setHighlightWords} />
            </label>
          )}
        </Group>
      </div>
    </div>
  )
}
