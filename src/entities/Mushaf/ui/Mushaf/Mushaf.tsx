import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { surahs } from 'entities/AyahCard/model/surahs'
import { BasmalaSvg } from 'shared/ui/BasmalaSvg/BasmalaSvg'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetMushafPageQuery } from '../../api/mushafApi'
import { quranSurahPages } from '../../lib/quranSurahPages'
import { groupByLine } from '../../utils/groupByLine'
import type { MushafChapter, MushafWord } from '../../model/types'
import { PaginationControls } from '../PaginationControls/PaginationControls'
import { MushafLine } from '../MushafLine/MushafLine'
import styles from './Mushaf.module.scss'

interface MushafProps {
  chapterId: number
  chapters?: MushafChapter[]
  playingWord: number | null
  onPlayWord: (word: MushafWord) => void
}

export const Mushaf = ({ chapterId, chapters, playingWord, onPlayWord }: MushafProps) => {
  const [selectedPage, setSelectedPage] = useState<number | null>(null)
  const { t } = useTranslation()
  const chapter = chapters?.find(surah => surah.id === chapterId)
  const page = selectedPage ?? chapter?.pages[0] ?? quranSurahPages[chapterId] ?? 1
  const { currentData, isError, refetch } = useGetMushafPageQuery(page)
  const lines = currentData ? groupByLine(currentData.verses, page) : []
  const pageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const sheet = pageRef.current
    if (!sheet) return
    const rows = [...sheet.querySelectorAll<HTMLElement>('[data-mushaf-line]')]
    const fit = () => {
      const scale = rows.reduce((ratio, line) => {
        const width = line.offsetWidth
        const available = line.parentElement?.clientWidth
        return width && available ? Math.min(ratio, available / width) : ratio
      }, 1)
      sheet.style.setProperty('--mushaf-scale', String(scale))
    }
    const observer = new ResizeObserver(fit)
    observer.observe(sheet)
    rows.forEach(row => observer.observe(row))
    fit()
    return () => observer.disconnect()
  }, [currentData])

  return (
    <section className={styles.mushafContainer} aria-label={t('Мусхаф')}>
      {lines.length ? (
        <div ref={pageRef} className={styles.page} lang="ar" dir="rtl">
          {lines.map(line => (
            <Fragment key={line.words[0].line_number}>
              {line.chapterStarts.map(id => {
                const surah = chapters?.find(item => item.id === id)
                const name = surah?.name_arabic ?? surahs[id]?.arabic
                const basmala = surah?.bismillah_pre ?? (id !== 1 && id !== 9)
                return (
                  <header key={id} className={styles.chapter}>
                    <h2>{name}</h2>
                    {basmala && (
                      <div className={styles.basmala} role="img" aria-label="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ">
                        <BasmalaSvg />
                      </div>
                    )}
                  </header>
                )
              })}
              <MushafLine words={line.words} playingWord={playingWord} onPlayWord={onPlayWord} />
            </Fragment>
          ))}
        </div>
      ) : isError ? (
        <div className={styles.status} role="alert">
          {t('Не удалось загрузить аяты')}{' '}
          <button type="button" className={styles.retry} onClick={() => void refetch()}>{t('Повторить')}</button>
        </div>
      ) : (
        <div className={styles.status} role="status">{t(currentData ? 'Аяты не найдены' : 'Загрузка')}</div>
      )}
      <PaginationControls page={page} setPage={setSelectedPage} />
    </section>
  )
}
