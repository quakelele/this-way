import { useEffect, useRef } from 'react'
import { Bookmark, LoaderCircle } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import type { AllahName } from 'entities/AllahNames/model/names'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { useTranslation } from 'shared/hooks/useTranslation'
import { nameTrack } from '../../lib/nameTrack'
import styles from './NamesGrid.module.scss'

interface NamesGridProps {
  names: AllahName[]
  bookmarks: number[]
  onToggleBookmark: (number: number) => void
}

export const NamesGrid = ({ names, bookmarks, onToggleBookmark }: NamesGridProps) => {
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const lang = useSelector((state: RootState) => state.language.lang.localLanguage) === 'az' ? 'az' : 'ru'
  const activeNumber = player.current?.kind === 'name' ? player.current.number : undefined
  const activeCard = useRef<HTMLLIElement>(null)

  // The page follows the names while they are played one after another.
  useEffect(() => {
    if (player.playingNames) activeCard.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [activeNumber, player.playingNames])

  return (
    <ol className={styles.grid}>
      {names.map(item => {
        const { name, meaning } = item[lang]
        const active = activeNumber === item.number
        const status = active ? player.status : 'idle'
        const bookmarked = bookmarks.includes(item.number)
        const bookmarkLabel = `${t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')} · ${name}`
        // A name of three words does not fit in half of a phone.
        const wide = item.arabic.split(' ').length > 2
        return (
          <li key={item.number} ref={active ? activeCard : undefined} data-wide={wide || undefined}>
            <button type="button" className={styles.card} data-active={active || undefined}
              aria-label={`${t(status === 'playing' ? 'Пауза' : 'Воспроизвести')} · ${name}, ${meaning}`}
              onClick={() => player.toggleTrack(nameTrack(item))}>
              <span className={styles.number}>
                {status === 'loading' ? <LoaderCircle size={15} className={styles.spin} aria-hidden="true" /> : item.number}
              </span>
              <span className={styles.arabic} lang="ar" dir="rtl">{item.arabic}</span>
              <strong>{name}</strong>
              <span className={styles.meaning}>{meaning}</span>
              {status === 'error' && (
                <span className={styles.error} role="alert">{t('Не удалось воспроизвести аудио')}</span>
              )}
            </button>
            <button type="button" className={styles.bookmark} aria-pressed={bookmarked}
              aria-label={bookmarkLabel} title={bookmarkLabel} onClick={() => onToggleBookmark(item.number)}>
              <Bookmark size={19} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ol>
  )
}
