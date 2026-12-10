import { useState } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import { Bookmark } from 'lucide-react'
import { QuranSearchForm } from '../QuranSearchForm/QuranSearchForm'
import type { SearchFormTypes } from 'shared/model/types'
import { useGetAyaInfiniteQuery } from 'features/QuranSearch/api/searchApi'
import { AyahCard } from 'entities/AyahCard/ui/AyahCard/AyahCard'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useIntersectionObserver } from 'features/QuranReader/hooks/useIntersectionObserver'
import { SearchAyahAudio } from 'features/QuranPlayer/ui/SearchAyahAudio'
import { useFavorites } from 'features/Favorites/hooks/useFavorites'
import styles from './QuranSearch.module.scss'

export const QuranSearch = () => {
  const [query, setQuery] = useState<SearchFormTypes>()
  const { currentData, isFetching, isError, fetchNextPage, hasNextPage, refetch } =
    useGetAyaInfiniteQuery(query ?? skipToken)
  const observerRef = useIntersectionObserver({ isFetching, hasNextPage: hasNextPage && !isError, fetchNextPage })
  const { t } = useTranslation()
  const { favorites, toggleFavorite } = useFavorites()
  const title = t('Поиск в Коране')
  const accent = t('Коране')
  const split = title.lastIndexOf(accent)
  const results = currentData?.pages.flatMap(page => page.search.results) ?? []
  const total = currentData?.pages[0]?.search.total_results

  return (
    <main className={styles.page} data-search-page>
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.arabicTitle} lang="ar" dir="rtl">الْقُرْآنُ الْكَرِيمُ</div>
          <h1>{split < 0 ? title : <>{title.slice(0, split)}<span>{accent}</span>{title.slice(split + accent.length)}</>}</h1>
          <p>{t('Найдите аяты и получите духовное руководство')}</p>
        </header>

        <QuranSearchForm setQuery={setQuery} isLoading={isFetching && !currentData} />

        {query && (
          <section className={styles.results} aria-labelledby="search-results-heading">
            <h2 id="search-results-heading">{t('Результаты поиска')}{typeof total === 'number' ? ` · ${total}` : ''}</h2>
            {!results.length && !isError && (
              <p className={styles.status} role="status">
                {t(isFetching || !currentData ? 'Поиск...' : 'Аяты не найдены')}
              </p>
            )}
            {results.map(ayah => {
              const saved = favorites.includes(ayah.verse_key)
              return (
                <AyahCard key={ayah.verse_id} {...ayah} audioActions={
                  <div className={styles.resultActions}>
                    <SearchAyahAudio verseKey={ayah.verse_key} />
                    <button type="button" aria-pressed={saved}
                      aria-label={`${t(saved ? 'Удалить закладку' : 'Добавить закладку')} · ${ayah.verse_key}`}
                      onClick={() => toggleFavorite(ayah.verse_key)}>
                      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>
                  </div>
                } />
              )
            })}
            {isError ? (
              <div className={styles.status} role="alert">
                <p>{t('Не удалось загрузить результаты поиска')}</p>
                <button type="button" className={styles.more} onClick={() => {
                  if (hasNextPage && currentData) void fetchNextPage()
                  else void refetch()
                }}>{t('Повторить')}</button>
              </div>
            ) : hasNextPage && (
              <div ref={observerRef} className={styles.status}>
                <button type="button" className={styles.more} disabled={isFetching} onClick={() => void fetchNextPage()}>
                  {t(isFetching ? 'Загрузка' : 'Загрузить ещё аяты')}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
