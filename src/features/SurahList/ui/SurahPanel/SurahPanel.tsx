import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import type { RootState } from 'app/store/store'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetSurahListByLanguageQuery } from '../../api/surahListApi'
import { filterSurahs } from '../../lib/filterSurahs'
import type { SurahType } from '../../model/types'
import styles from './SurahPanel.module.scss'

interface SurahPanelProps {
  searchLabel: string
  current?: number
  /** What the end of a row shows: the Arabic name or the number of ayahs. */
  renderEnd: (surah: SurahType) => ReactNode
  /** A button of its own at the end of a row. */
  renderAction?: (surah: SurahType) => ReactNode
  /** A row is a link, or a button when `onSelect` is given. */
  hrefFor?: (chapterId: number) => string
  onSelect?: (chapterId: number) => void
}

/** All the surahs in a narrow column at the side of a wide screen. */
export const SurahPanel = ({ searchLabel, current, renderEnd, renderAction, hrefFor, onSelect }: SurahPanelProps) => {
  const { t } = useTranslation()
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { currentData, isError, refetch } = useGetSurahListByLanguageQuery({ localLanguage })
  const [search, setSearch] = useState('')
  const list = useRef<HTMLUListElement>(null)
  const chapters = filterSurahs(currentData?.chapters, search)
  const loaded = !!currentData

  // Only the list itself moves: `scrollIntoView` would move the page too.
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[data-current]')
    if (!row || !list.current) return
    const box = list.current.getBoundingClientRect()
    const { top, bottom, height } = row.getBoundingClientRect()
    if (top < box.top || bottom > box.bottom) list.current.scrollTop += top - box.top - (box.height - height) / 2
  }, [current, loaded])

  return (
    <div className={styles.panel}>
      <label className={styles.search}>
        <Search size={17} aria-hidden="true" />
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          aria-label={searchLabel} placeholder={searchLabel} />
      </label>
      {chapters?.length ? (
        <ul className={styles.list} ref={list}>
          {chapters.map(surah => {
            const content = (
              <>
                <span className={styles.number}>{surah.id}</span>
                <span className={styles.name}>{t(surahOptions[surah.id - 1].label.russian)}</span>
                <span className={styles.end}>{renderEnd(surah)}</span>
              </>
            )
            const selected = surah.id === current
            return (
              <li key={surah.id} data-current={selected || undefined} data-action={!!renderAction || undefined}>
                {hrefFor
                  ? <Link className={styles.row} to={hrefFor(surah.id)} aria-current={selected ? 'page' : undefined}>{content}</Link>
                  : <button type="button" className={styles.row} aria-current={selected || undefined}
                      onClick={() => onSelect?.(surah.id)}>{content}</button>}
                {renderAction?.(surah)}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className={styles.status} role={isError ? 'alert' : 'status'}>
          <p>{t(isError ? 'Не удалось загрузить список сур' : currentData ? 'Суры не найдены' : 'Загрузка')}</p>
          {isError && <button type="button" onClick={() => void refetch()}>{t('Повторить')}</button>}
        </div>
      )}
    </div>
  )
}
