import { allahNames } from 'entities/AllahNames/model/names'
import { useNameBookmarks } from 'features/AllahNames/hooks/useNameBookmarks'
import { NamesGrid } from 'features/AllahNames/ui/NamesGrid/NamesGrid'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './NamesPage.module.scss'

export const NamesPage = () => {
  const { t } = useTranslation()
  const { bookmarks, toggleBookmark } = useNameBookmarks()

  return (
    <main className={styles.page} data-names-page>
      <header className={styles.header}>
        <div className={styles.arabicTitle} lang="ar" dir="rtl">أَسْمَاءُ اللَّهِ الْحُسْنَىٰ</div>
        <h1>{t('Имена Аллаха')}</h1>
        <p>{t('Нажмите на имя, чтобы услышать, как оно читается')}</p>
      </header>
      <NamesGrid names={allahNames} bookmarks={bookmarks} onToggleBookmark={toggleBookmark} />
    </main>
  )
}
