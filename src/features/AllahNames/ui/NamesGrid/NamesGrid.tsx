import { Bookmark, LoaderCircle, Pause, Volume2 } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import type { AllahName } from 'entities/AllahNames/model/names'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { useTranslation } from 'shared/hooks/useTranslation'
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

  return (
    <ol className={styles.grid}>
      {names.map(item => {
        const { name, meaning } = item[lang]
        const active = player.current?.kind === 'name' && player.current.number === item.number
        const status = active ? player.status : 'idle'
        const Icon = status === 'playing' ? Pause : status === 'loading' ? LoaderCircle : Volume2
        const bookmarked = bookmarks.includes(item.number)
        const bookmarkLabel = `${t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')} · ${name}`
        return (
          <li key={item.number}>
            <button type="button" className={styles.card} data-active={active || undefined}
              aria-label={`${t(status === 'playing' ? 'Пауза' : 'Воспроизвести')} · ${name}, ${meaning}`}
              onClick={() => player.toggleTrack({
                kind: 'name', number: item.number, text: item.arabic, url: `/audio/names/${item.number}.mp3`,
              })}>
              <span className={styles.top}>
                <Icon size={19} className={status === 'loading' ? styles.spin : undefined} aria-hidden="true" />
                <span>{item.number}</span>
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
              <Bookmark size={20} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
          </li>
        )
      })}
    </ol>
  )
}
