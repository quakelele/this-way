import { Fragment, memo, useEffect, useMemo } from 'react'
import { surahs } from 'entities/AyahCard/model/surahs'
import { BasmalaSvg } from 'shared/ui/BasmalaSvg/BasmalaSvg'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetMushafPageQuery } from '../../api/mushafApi'
import { isFullLine, mushafFontFamily, useMushafFont } from '../../lib/mushafFont'
import { pageParts } from '../../lib/quranParts'
import { groupByLine } from '../../utils/groupByLine'
import type { MushafChapter, MushafVerse, MushafWord } from '../../model/types'
import { MushafLine } from '../MushafLine/MushafLine'
import { MushafParts } from './MushafParts'
import styles from './Mushaf.module.scss'

interface Props {
  page: number
  /** Beside the page being read, waiting to be turned to. */
  side?: 'next' | 'previous'
  /** On a phone the page fills the screen, and the juz is in the bar above it. */
  full: boolean
  hints: 'hover' | 'sound' | null
  chapters?: MushafChapter[]
  targetVerse?: string
  recitedVerse?: string
  spokenWord: number | null
  playingWord: number | null
  onPlayWord: (word: MushafWord) => void
  onLoaded: (page: number, verseKeys: string[]) => void
  onPartsClick: () => void
}

export const MushafPage = memo(({
  page, side, full, hints, chapters, targetVerse, recitedVerse, spokenWord, playingWord, onPlayWord, onLoaded, onPartsClick,
}: Props) => {
  const { t } = useTranslation()
  const { currentData, isError, refetch } = useGetMushafPageQuery(page)
  const lines = useMemo(() => currentData ? groupByLine(currentData.verses, page) : [], [currentData, page])
  const parts = currentData?.verses.length ? pageParts(currentData.verses, page) : null
  const font = useMushafFont(page)

  useEffect(() => {
    if (!currentData || side) return
    // An ayah that only ends on this page comes after the ones that begin on it.
    const begins = (verse: MushafVerse) => verse.words[0]?.page_number === page
    const verses = [...currentData.verses].sort((a, b) => Number(begins(b)) - Number(begins(a)))
    onLoaded(page, verses.map(verse => verse.verse_key))
  }, [currentData, page, side, onLoaded])

  return (
    <div className={styles.sheet} data-side={side} inert={!!side} aria-hidden={side ? true : undefined}>
      {lines.length && font.ready ? (
        <div className={styles.page}>
          {parts && !full && (
            <div className={styles.parts}><MushafParts parts={parts} onClick={onPartsClick} /></div>
          )}
          <div className={styles.lines} lang="ar" dir="rtl" style={{ fontFamily: mushafFontFamily(page) }}>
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
                <MushafLine words={line.words} full={isFullLine(line.words, page)}
                  targetVerse={recitedVerse ?? targetVerse}
                  spokenWord={line.words.some(word => word.verse_key === recitedVerse) ? spokenWord : null}
                  playingWord={playingWord} onPlayWord={onPlayWord} hints={hints} />
              </Fragment>
            ))}
          </div>
          {full && <span className={styles.number} aria-label={`${t('Страница')} ${page}`}>{page}</span>}
        </div>
      ) : isError || font.isError ? (
        <div className={styles.status} role="alert">
          {t('Не удалось загрузить аяты')}{' '}
          <button type="button" className={styles.retry} onClick={() => {
            if (isError) void refetch()
            if (font.isError) font.retry()
          }}>{t('Повторить')}</button>
        </div>
      ) : (
        <div className={styles.status} role="status">{t(currentData && !lines.length ? 'Аяты не найдены' : 'Загрузка')}</div>
      )}
    </div>
  )
})
