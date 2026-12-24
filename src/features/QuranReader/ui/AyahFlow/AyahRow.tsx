import type { KeyboardEvent } from 'react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useHold } from '../../hooks/useHold'
import type { HoldPoint } from '../../hooks/useHold'
import styles from './AyahFlow.module.scss'

interface AyahRowProps {
  verseKey: string
  text?: string
  locale?: string
  bookmarked: boolean
  playing?: boolean
  selected?: boolean
  /** The text opens a window, and not a column beside it. */
  opensDialog?: boolean
  onOpen?: () => void
  onBookmark?: () => void
  /** The ayah was held: the menu is asked for. */
  onMenu?: (point: HoldPoint) => void
  /** The example in the settings is not the ayah of the page, so it has no address. */
  isSample?: boolean
}

/** An ayah of the translation. The markup is the same in all the layouts: the attributes of the container change the look. */
export const AyahRow = ({
  verseKey, text, locale, bookmarked, playing, selected, opensDialog, onOpen, onBookmark, onMenu, isSample,
}: AyahRowProps) => {
  const { t } = useTranslation()
  const hold = useHold(onMenu)
  const number = verseKey.split(':')[1]
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onOpen?.()
  }
  return (
    <article className={styles.ayah} id={isSample ? undefined : `ayah-${verseKey}`} tabIndex={-1} aria-label={verseKey}
      data-long={number.length > 2 || undefined} data-saved={bookmarked || undefined} data-playing={playing || undefined} data-selected={selected || undefined} {...hold}>
      <span className={styles.text} lang={locale} role="button" tabIndex={0} aria-haspopup={opensDialog ? 'dialog' : undefined}
        onKeyDown={onKeyDown}
        // The end of selecting the text to copy it is not a tap.
        onClick={() => { if (window.getSelection()?.isCollapsed ?? true) onOpen?.() }}>
        {text}
      </span>
      <button type="button" className={styles.mark} onClick={onBookmark} aria-pressed={bookmarked}
        aria-label={`${t('Аят')} ${number}, ${t('Закладка').toLowerCase()}`}
        title={t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')}>
        <span>{number}</span>
        <svg className={styles.icon} width="16" height="18" viewBox="0 0 16 18" aria-hidden="true">
          <path d="M2 1h12v16l-6-4.5L2 17z" />
        </svg>
      </button>
    </article>
  )
}
