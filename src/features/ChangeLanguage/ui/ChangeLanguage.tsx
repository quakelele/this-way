import { Globe } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { setLanguageFromHeader } from 'app/store/slice/languageSlice'
import type { RootState } from 'app/store/store'
import { LANGUAGES, otherLanguage } from '../lib/languages'
import styles from './ChangeLanguage.module.scss'

/** There are two languages, so one press changes them, like the theme. */
export const ChangeLanguage = () => {
  const dispatch = useDispatch()
  const language = useSelector((state: RootState) => state.language.lang.localLanguage)
  const other = otherLanguage(language)

  return (
    <button type="button" className={styles.langToggle} lang={other} title={LANGUAGES[other]}
      aria-label={LANGUAGES[other]} onClick={() => dispatch(setLanguageFromHeader(other))}>
      <Globe size={20} aria-hidden="true" />
      <span className={styles.langLabel}>{language.toUpperCase()}</span>
    </button>
  )
}
