import { setLanguageFromHeader } from 'app/store/slice/languageSlice'
import styles from './ChangeLanguage.module.scss'
import { useDispatch, useSelector } from 'react-redux'
import { RootState } from 'app/store/store'
import { useEffect, useId, useRef, useState } from 'react'
import { Check, Globe } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'

export const ChangeLanguage = () => {
  const [langOpen, setLangOpen] = useState(false)
  const { localLanguage } = useSelector(
    (state: RootState) => state.language.lang
  )
  const langRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const { t } = useTranslation()

  useEffect(() => {
    const closeOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false)
      }
    }
    document.addEventListener('mousedown', closeOutside)
    return () => document.removeEventListener('mousedown', closeOutside)
  }, [])

  const dispatch = useDispatch()
  const closeAndRefocus = () => {
    setLangOpen(false)
    toggleRef.current?.focus()
  }

  const changeLanguage = (lang: 'ru' | 'az') => {
    dispatch(setLanguageFromHeader(lang))
    closeAndRefocus()
  }
  return (
    <div
      className={styles.langWrapper}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setLangOpen(false)
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && langOpen) {
          event.preventDefault()
          closeAndRefocus()
        }
      }}
      ref={langRef}>
      <button
        ref={toggleRef}
        className={styles.langToggle}
        onClick={() => setLangOpen(prev => !prev)}
        aria-controls={listId}
        aria-expanded={langOpen}
        aria-label={t('Выберите язык')}>
        <Globe size={20} aria-hidden="true" />
        <span className={styles.langLabel}>{localLanguage?.toUpperCase()}</span>
      </button>
      <ul id={listId} className={styles.langDropdown} hidden={!langOpen}>
        <li>
          <button lang="ru" aria-pressed={localLanguage === 'ru'} onClick={() => changeLanguage('ru')}>
            Русский {localLanguage === 'ru' && <Check size={17} aria-hidden="true" />}
          </button>
        </li>
        <li>
          <button lang="az" aria-pressed={localLanguage === 'az'} onClick={() => changeLanguage('az')}>
            Azərbaycan {localLanguage === 'az' && <Check size={17} aria-hidden="true" />}
          </button>
        </li>
      </ul>
    </div>
  )
}
