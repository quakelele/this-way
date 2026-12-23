import { Fragment, useEffect, useMemo, useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { skipToken } from '@reduxjs/toolkit/query'
import { useSpokenWord } from 'features/QuranPlayer/model/useSpokenWord'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { surahs } from 'entities/AyahCard/model/surahs'
import { BasmalaSvg } from 'shared/ui/BasmalaSvg/BasmalaSvg'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetMushafPageQuery } from '../../api/mushafApi'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { quranSurahPages } from '../../lib/quranSurahPages'
import { isFullLine, mushafFontFamily, useMushafFont } from '../../lib/mushafFont'
import { QUARTER_SIGN, pageParts } from '../../lib/quranParts'
import { groupByLine } from '../../utils/groupByLine'
import type { MushafChapter, MushafVerse, MushafWord } from '../../model/types'
import { PaginationControls } from '../PaginationControls/PaginationControls'
import { MushafLine } from '../MushafLine/MushafLine'
import styles from './Mushaf.module.scss'

const QUARTERS = ['', '¼', '½', '¾']

interface MushafProps {
  chapterId: number
  page?: number
  targetVerse?: string
  /** The ayah the reciter is at, on any page. */
  recitedVerse?: string
  chapters?: MushafChapter[]
  playingWord: number | null
  onPlayWord: (word: MushafWord) => void
  onPageChange: (page: number) => void
  onPageLoaded: (page: number, verseKeys: string[]) => void
  /** Opens the choice of the juz and the hizb. */
  onPartsClick: () => void
}

export const Mushaf = ({
  chapterId, page: selectedPage, targetVerse, recitedVerse, chapters, playingWord, onPlayWord, onPageChange, onPageLoaded, onPartsClick,
}: MushafProps) => {
  const { t } = useTranslation()
  const chapter = chapters?.find(surah => surah.id === chapterId)
  const page = selectedPage ?? chapter?.pages[0] ?? quranSurahPages[chapterId] ?? 1
  const { currentData, isError, refetch } = useGetMushafPageQuery(page)
  const lines = useMemo(() => currentData ? groupByLine(currentData.verses, page) : [], [currentData, page])
  const parts = currentData?.verses.length ? pageParts(currentData.verses, page) : null
  const font = useMushafFont(page)

  useEffect(() => {
    if (!currentData) return
    // An ayah that only ends on this page comes after the ones that begin on it.
    const begins = (verse: MushafVerse) => verse.words[0]?.page_number === page
    const verses = [...currentData.verses].sort((a, b) => Number(begins(b)) - Number(begins(a)))
    onPageLoaded(page, verses.map(verse => verse.verse_key))
  }, [currentData, page, onPageLoaded])

  const spokenWord = useSpokenWord(!!recitedVerse)
  const recitedHere = currentData?.verses.find(verse => verse.verse_key === recitedVerse)
  const { currentData: elsewhere } = useGetVerseQuery(recitedVerse && currentData && !recitedHere
    ? { verseKey: recitedVerse, translation: optionsQuranReader[0].value } : skipToken)
  const recitedPage = recitedHere
    ? (recitedHere.words.find(word => word.position === spokenWord) ?? recitedHere.words[0]).page_number
    : elsewhere?.verse.page_number
  const lastRecitedPage = useRef<number | undefined>(undefined)

  // The page turns with the reciter only for a reader who was on the page being recited.
  useEffect(() => {
    if (!recitedPage) return
    const following = lastRecitedPage.current === page
    lastRecitedPage.current = recitedPage
    if (following && recitedPage !== page) onPageChange(recitedPage)
  }, [recitedPage, page, onPageChange])

  return (
    <section className={styles.mushafContainer} aria-label={t('Мусхаф')}>
      {lines.length && font.ready ? (
        <div className={styles.page}>
          {parts && (
            <div className={styles.parts}>
              <button type="button" aria-haspopup="dialog" title={t('Выбрать джуз или хизб')} onClick={onPartsClick}>
                {t('Джуз')} {parts.juz} · {t('Хизб')} {parts.hizb} <ChevronDown size={14} aria-hidden="true" />
              </button>
              {parts.start && (
                <strong>
                  <span aria-hidden="true">{QUARTER_SIGN}</span>{' '}
                  {parts.start.juzBegins ? `${t('Джуз')} ${parts.start.juz}` : `${t('Хизб')} ${parts.start.hizb}`}
                  {' · '}{QUARTERS[parts.start.quarter] || t('начало')} · {parts.start.verseKey}
                </strong>
              )}
            </div>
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
                  playingWord={playingWord} onPlayWord={onPlayWord} />
              </Fragment>
            ))}
          </div>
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
      <PaginationControls page={page} setPage={onPageChange} />
    </section>
  )
}
