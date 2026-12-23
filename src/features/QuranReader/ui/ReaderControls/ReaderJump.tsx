import { useState } from 'react'
import type { FormEvent } from 'react'
import { InputNumber, Select } from 'antd'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { useTranslation } from 'shared/hooks/useTranslation'
import { surahOptions } from '../../constants/surahs'
import { HIZB_STARTS, JUZ_STARTS } from '../../lib/hizbStarts'
import styles from './ReaderControls.module.scss'

const PARTS = [
  { label: 'Джуз', starts: JUZ_STARTS },
  { label: 'Хизб', starts: HIZB_STARTS },
]

interface ReaderJumpProps {
  chapterId: number
  showMushaf: boolean
  onJump: (chapterId: number, verse: number) => Promise<boolean>
  onPageJump: (page: number) => void
}

export const ReaderJump = ({ chapterId, showMushaf, onJump, onPageJump }: ReaderJumpProps) => {
  const { t } = useTranslation()
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { currentData } = useGetSurahListByLanguageQuery({ localLanguage })
  const [chapter, setChapter] = useState(chapterId)
  const [verse, setVerse] = useState<number | null>(null)
  const [page, setPage] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const verseCount = currentData?.chapters.find(item => item.id === chapter)?.verses_count ?? 286

  const jump = async (toChapter: number, toVerse: number) => {
    setStatus('loading')
    setStatus(await onJump(toChapter, toVerse) ? 'idle' : 'error')
  }

  const submitVerse = (event: FormEvent) => {
    event.preventDefault()
    // The input is clamped on blur, so Enter can still bring a larger number.
    void jump(chapter, Math.min(verse ?? 1, verseCount))
  }

  const jumpToPart = (start: string) => {
    const [toChapter, toVerse] = start.split(':').map(Number)
    void jump(toChapter, toVerse)
  }

  return (
    <div className={styles.form}>
      <form className={styles.jump} onSubmit={submitVerse}>
        <div className={styles.field}>
          <label htmlFor="jump-surah">{t('Сура')}</label>
          <Select id="jump-surah" size="large" value={chapter} showSearch optionFilterProp="label"
            onChange={value => { setChapter(value); setVerse(null) }}
            options={surahOptions.map(option => ({
              value: option.value,
              label: `${option.value}. ${t(option.label.russian)} (${option.label.arabic})`,
            }))} />
        </div>
        <div className={styles.field}>
          <label htmlFor="jump-verse">{t('Номер аята')}</label>
          <InputNumber id="jump-verse" size="large" autoFocus inputMode="numeric" min={1} max={verseCount}
            precision={0} controls={false} placeholder={`1–${verseCount}`} value={verse} onChange={setVerse} />
        </div>
        <button type="submit" className={styles.submit} disabled={status === 'loading'}>{t('Перейти')}</button>
      </form>
      {status === 'error' && <p role="alert">{t('Не удалось загрузить аяты')}</p>}
      {showMushaf && (
        <form className={styles.jump} onSubmit={event => { event.preventDefault(); if (page) onPageJump(Math.min(page, 604)) }}>
          <div className={styles.field}>
            <label htmlFor="jump-page">{t('Страница')}</label>
            <InputNumber id="jump-page" size="large" inputMode="numeric" min={1} max={604}
              precision={0} controls={false} placeholder="1–604" value={page} onChange={setPage} />
          </div>
          <button type="submit" className={styles.submit} disabled={!page}>{t('Перейти')}</button>
        </form>
      )}
      {showMushaf && (
        <div className={styles.parts}>
          {PARTS.map(({ label, starts }) => (
            <div key={label} className={styles.field}>
              <label htmlFor={`jump-${label}`}>{t(label)}</label>
              {/* Opens at once: there is nothing else to fill in. */}
              <Select id={`jump-${label}`} size="large" showSearch optionFilterProp="label" popupMatchSelectWidth={false}
                value={null} placeholder={`1–${starts.length}`} disabled={status === 'loading'} onChange={jumpToPart}
                options={starts.map((start, index) => ({
                  value: start,
                  label: `${index + 1}. ${t(surahOptions[Number(start.split(':')[0]) - 1].label.russian)}, ${start}`,
                }))} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
