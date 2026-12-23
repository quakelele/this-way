import { useEffect, useState } from 'react'
import { Bookmark, Pause, Play } from 'lucide-react'
import { allahNames } from 'entities/AllahNames/model/names'
import { useNameBookmarks } from 'features/AllahNames/hooks/useNameBookmarks'
import { nameTrack } from 'features/AllahNames/lib/nameTrack'
import { NamesGrid } from 'features/AllahNames/ui/NamesGrid/NamesGrid'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { useTranslation } from 'shared/hooks/useTranslation'
import { normalize } from 'shared/lib/normalize'
import { StickySearch } from 'shared/ui/StickySearch/StickySearch'
import styles from './NamesPage.module.scss'

// "ар рахман" finds "Ар-Рахман".
const simplify = (text: string) => normalize(text).replace(/[-'’‘ʼ]/g, ' ')

export const NamesPage = () => {
  const { t } = useTranslation()
  const { bookmarks, toggleBookmark } = useNameBookmarks()
  const player = useQuranPlayer()
  const { playingNames, stopNames } = player
  const [search, setSearch] = useState('')
  const [onlySaved, setOnlySaved] = useState(false)

  // Away from this page there is no button to stop them.
  useEffect(() => stopNames, [stopNames])

  const filter = simplify(search)
  const names = allahNames.filter(({ number, arabic, ru, az }) =>
    (!onlySaved || bookmarks.includes(number)) &&
    (/^\d+$/.test(filter) ? String(number) === filter
      : [arabic, ru.name, ru.meaning, az.name, az.meaning].some(value => simplify(value).includes(filter))))
  const playing = playingNames && player.status !== 'paused' && player.status !== 'error'

  return (
    <main className={styles.page} data-names-page>
      <header className={styles.header}>
        <div className={styles.arabicTitle} lang="ar" dir="rtl">أَسْمَاءُ اللَّهِ الْحُسْنَىٰ</div>
        <h1>{t('Имена Аллаха')}</h1>
        <p>{t('Нажмите на имя, чтобы услышать его')}</p>
      </header>
      <StickySearch label={t('Имя, значение или номер')} value={search} onChange={setSearch}>
        <button type="button" className={styles.action} disabled={!names.length && !playingNames}
          onClick={() => playingNames ? player.toggle() : player.playNames(names.map(nameTrack))}>
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          <span>{t(playing ? 'Пауза' : playingNames ? 'Продолжить' : 'Слушать все')}</span>
        </button>
        <button type="button" className={styles.action} aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
          <Bookmark size={18} fill={onlySaved ? 'currentColor' : 'none'} aria-hidden="true" />
          <span>{t('Сохранённые')}:</span> {bookmarks.length}
        </button>
      </StickySearch>
      {names.length > 0
        ? <NamesGrid names={names} bookmarks={bookmarks} onToggleBookmark={toggleBookmark} />
        : <p className={styles.empty} role="status">{t(onlySaved && !bookmarks.length ? 'Пока нет закладок' : 'Имена не найдены')}</p>}
    </main>
  )
}
