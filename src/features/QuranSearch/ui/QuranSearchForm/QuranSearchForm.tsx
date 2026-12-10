import { useState } from 'react'
import { ChevronDown, Languages, LoaderCircle, Search, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import type { SearchFormTypes } from 'shared/model/types'
import { options } from 'features/QuranSearch/utils/options'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './QuranSearchForm.module.scss'

type Props = {
  setQuery: (arg: SearchFormTypes) => void
  isLoading: boolean
}

const examples: Record<string, string[]> = {
  ru: ['терпение', 'милость', 'вера', 'прощение', 'намаз'],
  az: ['səbir', 'mərhəmət', 'iman', 'bağışlanma', 'namaz'],
  tr: ['sabır', 'merhamet', 'iman', 'bağışlanma', 'namaz'],
  en: ['patience', 'mercy', 'faith', 'forgiveness', 'prayer'],
}

export const QuranSearchForm = ({ setQuery, isLoading }: Props) => {
  const { t } = useTranslation()
  const language = useSelector((state: RootState) => state.language.lang)
  const [translationId, setTranslationId] = useState(() =>
    (options.find(option => option.value === language.translationLanguage) ??
      options.find(option => option.selectedLanguage === language.localLanguage) ?? options[0]).value)
  const translation = options.find(option => option.value === translationId) ?? options[0]
  const [searchText, setSearchText] = useState('')
  const [error, setError] = useState(false)

  const submit = (value: string) => {
    const text = value.trim()
    if (text.length < 3) {
      setError(true)
      return
    }
    setError(false)
    setSearchText(text)
    setQuery({ translationId: translation.value, selectedLanguage: translation.selectedLanguage, searchText: text })
  }

  return (
    <>
      <form className={styles.card} onSubmit={event => { event.preventDefault(); submit(searchText) }}>
        <div className={styles.field}>
          <label htmlFor="search-translation"><Languages size={19} aria-hidden="true" />{t('Язык перевода')}</label>
          <div className={styles.selectShell}>
            <select id="search-translation" value={translationId}
              onChange={event => setTranslationId(Number(event.target.value))}>
              {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="search-text"><Search size={19} aria-hidden="true" />{t('Поиск по тексту')}</label>
          <div className={styles.inputShell}>
            <input id="search-text" type="search" placeholder={t('Введите слово или фразу...')} value={searchText}
              aria-invalid={error || undefined} aria-describedby={error ? 'search-text-error' : undefined}
              onChange={event => { setSearchText(event.target.value); setError(false) }} />
            <button type="button" className={styles.clear} aria-label={t('Очистить поиск')} disabled={!searchText}
              onClick={() => { setSearchText(''); setError(false); document.getElementById('search-text')?.focus() }}>
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          {error && <p id="search-text-error" role="alert" className={styles.error}>{t('Минимальное значение - 3')}</p>}
        </div>

        <button type="submit" className={styles.submit} disabled={isLoading}>
          {isLoading ? <LoaderCircle className={styles.spin} size={20} aria-hidden="true" /> : <Search size={21} aria-hidden="true" />}
          {t(isLoading ? 'Поиск...' : 'Найти аяты')}
        </button>
      </form>
      <section className={styles.examples} aria-labelledby="search-examples">
        <h2 id="search-examples">{t('Примеры поиска')}</h2>
        <div>
          {(examples[translation.selectedLanguage] ?? examples.ru).map(example => (
            <button type="button" key={example} onClick={() => submit(example)}>
              <Search size={15} aria-hidden="true" />{example}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
