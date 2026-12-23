import { startTransition, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import { useSpokenWord } from 'features/QuranPlayer/model/useSpokenWord'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useGetMushafPageQuery } from '../../api/mushafApi'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { quranSurahPages } from '../../lib/quranSurahPages'
import { usePageSwipe } from '../../lib/usePageSwipe'
import type { MushafChapter, MushafWord } from '../../model/types'
import { MushafNav } from '../MushafNav/MushafNav'
import { PaginationControls } from '../PaginationControls/PaginationControls'
import { pageParts } from '../../lib/quranParts'
import { MushafPage } from './MushafPage'
import { MushafParts } from './MushafParts'
import styles from './Mushaf.module.scss'

const LAST_PAGE = 604
const PHONE = '(max-width: 1023px)'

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
  /** The button that starts the reciter from this page. */
  action: ReactNode
  /** The bars over the page are away. Only on phones and tablets, where the page fills the screen. */
  clean: boolean
  onCleanChange: (clean: boolean) => void
}

export const Mushaf = ({
  chapterId, page: selectedPage, targetVerse, recitedVerse, chapters, playingWord, onPlayWord, onPageChange, onPageLoaded, onPartsClick, action, clean, onCleanChange,
}: MushafProps) => {
  const { t } = useTranslation()
  const chapter = chapters?.find(surah => surah.id === chapterId)
  const page = selectedPage ?? chapter?.pages[0] ?? quranSurahPages[chapterId] ?? 1
  const { currentData } = useGetMushafPageQuery(page)
  const phone = useMediaQuery(PHONE)
  const isClean = clean && phone

  // The pages on both sides are ready before the finger pulls them, but they do not hold up this one.
  const [ready, setReady] = useState<number[]>([])
  const showNear = useCallback(() => setReady(near => near.includes(page - 1) && near.includes(page + 1) ? near : [page - 1, page, page + 1]), [page])
  const isLoaded = !!currentData
  const parts = currentData?.verses.length ? pageParts(currentData.verses, page) : null
  useEffect(() => {
    if (!phone || !isLoaded) return
    const timer = window.setTimeout(() => startTransition(showNear), 300)
    return () => window.clearTimeout(timer)
  }, [phone, isLoaded, showNear])
  const pages = [page + 1, page, page - 1]
    .filter(item => item === page || (phone && ready.includes(item) && item >= 1 && item <= LAST_PAGE))

  const { track, handlers } = usePageSwipe({
    page, lastPage: LAST_PAGE, enabled: phone, onStart: showNear, onTurn: onPageChange,
    // The page itself stays as it is: only the bars over it go away and come back.
    onTap: () => onCleanChange(!isClean),
  })

  useEffect(() => {
    if (!isClean) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCleanChange(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isClean, onCleanChange])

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
    <section className={styles.mushafContainer} aria-label={t('Мусхаф')} data-mushaf-full={phone || undefined}
      data-mushaf-clean={isClean || undefined}>
      {phone ? (
        <div className={styles.top} inert={isClean}>
          <div className={styles.parts}>{parts && <MushafParts parts={parts} onClick={onPartsClick} />}</div>
          <b aria-label={`${t('Страница')} ${page}`}>{page}</b>
          {action}
        </div>
      ) : (
        <div className={styles.desk}>
          {action}
          <MushafNav page={page} lastPage={LAST_PAGE} setPage={onPageChange} />
        </div>
      )}
      <div className={styles.pager} {...handlers}>
        <div className={styles.track} ref={track}>
          {pages.map(item => {
            const here = item === page
            return (
              <MushafPage key={item} page={item} side={here ? undefined : item > page ? 'next' : 'previous'}
                full={phone} hints={!here ? null : phone ? 'sound' : 'hover'} chapters={chapters} onPlayWord={onPlayWord} onLoaded={onPageLoaded} onPartsClick={onPartsClick}
                targetVerse={here ? targetVerse : undefined} recitedVerse={here ? recitedVerse : undefined}
                spokenWord={here ? spokenWord : null} playingWord={here ? playingWord : null} />
            )
          })}
        </div>
      </div>
      {!phone && <PaginationControls page={page} setPage={onPageChange} />}
    </section>
  )
}
