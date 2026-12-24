import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Language } from 'app/store/slice/languageSlice'
import { holdBars } from 'shared/hooks/useVisibleInScroll'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { useTranslation } from 'shared/hooks/useTranslation'
import { SectionLink } from 'shared/ui/SectionLink/SectionLink'
import { ROUTE } from 'shared/lib/constants'
import { useFavorites } from 'features/Favorites/hooks/useFavorites'
import { useQuranPlayer, useWordAudio } from 'features/QuranPlayer/model/playerContext'
import { AyahCardQuran } from 'entities/AyahCard/ui/AyahCardQuran/AyahCardQuran'
import { AYAH_PAGE_SIZE, useGetAyaInfiniteQuery } from '../../api/quranApi'
import { useIntersectionObserver } from '../../hooks/useIntersectionObserver'
import { readingArea } from '../../lib/readingArea'
import { optionsQuranReader } from '../../lib/optionsQuranReader'
import { surahOptions } from '../../constants/surahs'
import type { PageStyle } from '../../lib/pageStyles'
import type { TextLook } from '../../lib/textLook'
import type { Verses } from '../../model/types'
import { TranslationText } from '../TranslationText/TranslationText'
import styles from './ReaderContent.module.scss'

interface ReaderContentProps {
  chapterId: number
  targetVerse?: string
  showTranslation: boolean
  showTranscription: boolean
  translationOnly: boolean
  pageStyle: PageStyle
  textLook: TextLook
  language: Language
  onAyahInView: (verseKey: string, page: number) => void
}

export const ReaderContent = ({
  chapterId, targetVerse, showTranslation, showTranscription, translationOnly, pageStyle, textLook, language, onAyahInView,
}: ReaderContentProps) => {
  const { t } = useTranslation()
  const isWide = useMediaQuery('(min-width: 1024px)')
  const { favorites, toggleFavorite } = useFavorites()
  const player = useQuranPlayer()
  const { playingWord, playWord } = useWordAudio()
  const currentVerse = player.current?.kind === 'ayah' ? player.current.verseKey : null
  const sequenceVerse = player.chapterSequence?.chapterId === chapterId &&
    player.current?.kind === 'ayah' && player.current.verseKey.startsWith(`${chapterId}:`)
    ? player.current.verseKey : undefined
  const [readerStart] = useState(() => targetVerse ?? (player.status === 'playing' ? sequenceVerse : undefined))
  const startPage = readerStart ? Math.max(1, Math.ceil(Number(readerStart.split(':')[1]) / AYAH_PAGE_SIZE)) : 1
  const translationLocale = optionsQuranReader.find(option => option.value === language.translationLanguage)?.localLanguage
  const {
    currentData, isFetching, isError, isFetchingNextPage, isFetchingPreviousPage,
    fetchNextPage, fetchPreviousPage,
    hasNextPage, hasPreviousPage, refetch,
  } = useGetAyaInfiniteQuery({
    id: String(chapterId),
    startPage,
    language: {
      translationLanguage: language.translationLanguage,
      localLanguage: translationLocale ?? language.localLanguage,
      isTajweedEnabled: language.isTajweedEnabled,
    },
  }, { initialPageParam: startPage })
  const observerRef = useIntersectionObserver({
    isFetching,
    hasNextPage: hasNextPage && !isError,
    fetchNextPage,
  })
  const verses = currentData?.pages.flatMap(page => page.verses) ?? []
  const targetReady = verses.some(verse => verse.verse_key === targetVerse)
  const sequenceReady = verses.some(verse => verse.verse_key === sequenceVerse)
  const firstVerseNumber = verses[0]?.verse_number
  const lastVerseNumber = verses[verses.length - 1]?.verse_number
  const [pageInView, setPageInView] = useState<number>()
  const wentToTarget = useRef(false)
  const lastFollowed = useRef<string | undefined>(undefined)
  // The last ayah reported. In the book several ayahs share a line, and this one stays the one being read.
  const inView = useRef<string | undefined>(undefined)
  const contentRef = useRef<HTMLElement>(null)
  const stopKeeping = useRef<() => void>(undefined)

  useEffect(() => {
    if (!targetReady || wentToTarget.current) return
    wentToTarget.current = true
    const goToTarget = () => {
      inView.current = targetVerse
      holdBars()
      document.getElementById(`ayah-${targetVerse}`)?.scrollIntoView({ block: 'start' })
    }
    // The transcription comes later and makes the ayahs above taller, so the ayah is kept
    // in its place until the reader touches the page. Otherwise the place is lost.
    const observer = new ResizeObserver(goToTarget)
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const stop = () => {
      observer.disconnect()
      events.forEach(name => window.removeEventListener(name, stop))
    }
    const timer = requestAnimationFrame(() => {
      document.getElementById(`ayah-${targetVerse}`)?.focus({ preventScroll: true })
      goToTarget()
      if (contentRef.current) observer.observe(contentRef.current)
      events.forEach(name => window.addEventListener(name, stop, { passive: true }))
    })
    stopKeeping.current = stop
    return () => {
      cancelAnimationFrame(timer)
      stop()
    }
  }, [targetReady, targetVerse])

  useEffect(() => {
    if (!sequenceVerse || player.status !== 'playing') return
    if (sequenceReady) {
      if (lastFollowed.current === sequenceVerse) return
      lastFollowed.current = sequenceVerse
      const ayah = document.getElementById(`ayah-${sequenceVerse}`)
      const bounds = ayah?.getBoundingClientRect()
      const area = readingArea()
      if (bounds && (bounds.top < area.top || bounds.top > area.bottom - 65)) {
        stopKeeping.current?.()
        holdBars()
        inView.current = sequenceVerse
        ayah?.scrollIntoView({ block: 'start' })
      }
      return
    }
    if (isFetching || isError) return
    const number = Number(sequenceVerse.split(':')[1])
    if (hasNextPage && lastVerseNumber && number > lastVerseNumber) void fetchNextPage()
    if (hasPreviousPage && firstVerseNumber && number < firstVerseNumber) void fetchPreviousPage()
  }, [sequenceVerse, sequenceReady, player.status, isFetching, isError, hasNextPage, hasPreviousPage,
    firstVerseNumber, lastVerseNumber, fetchNextPage, fetchPreviousPage])

  useEffect(() => {
    const loaded = currentData?.pages.flatMap(page => page.verses) ?? []
    let frame = 0
    const report = () => {
      frame = 0
      const top = readingArea().top + 24
      const boundsOf = (item?: Verses) => item && document.getElementById(`ayah-${item.verse_key}`)?.getBoundingClientRect()
      const last = loaded.find(item => item.verse_key === inView.current)
      const bounds = boundsOf(last)
      const verse = bounds && bounds.top <= top && bounds.bottom > top
        ? last : loaded.find(item => (boundsOf(item)?.bottom ?? 0) > top)
      if (!verse) return
      inView.current = verse.verse_key
      setPageInView(verse.page_number)
      onAyahInView(verse.verse_key, verse.page_number)
    }
    const onScroll = () => { frame ||= requestAnimationFrame(report) }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [currentData, onAyahInView])

  const onNeedMore = useCallback((number: number) => {
    if (isFetching || isError) return
    if (hasNextPage && lastVerseNumber && number > lastVerseNumber) void fetchNextPage()
    if (hasPreviousPage && firstVerseNumber && number < firstVerseNumber) void fetchPreviousPage()
  }, [isFetching, isError, hasNextPage, hasPreviousPage, firstVerseNumber, lastVerseNumber, fetchNextPage, fetchPreviousPage])

  const toolsFor = (ayah: Verses) => {
    const selected = currentVerse === ayah.verse_key
    return {
      active: selected && player.status !== 'error',
      playing: selected && player.status === 'playing',
      loading: selected && player.status === 'loading',
      bookmarked: favorites.includes(ayah.verse_key),
      onPlay: () => {
        if (selected && (player.status === 'playing' || player.voice === player.reciter && sequenceVerse === ayah.verse_key)) player.toggle()
        else player.playChapterFrom(chapterId, ayah.verse_number)
      },
      onBookmark: () => toggleFavorite(ayah.verse_key),
    }
  }

  return (
    <section className={styles.content} ref={contentRef}>
      {hasPreviousPage && (
        <div className={styles.status}>
          <button disabled={isFetching} className={styles.link} onClick={() => void fetchPreviousPage()}>
            {t(isFetchingPreviousPage ? 'Загрузка' : 'Предыдущие аяты')}
          </button>
        </div>
      )}

      {!verses.length && (
        <div className={styles.status} role={isError ? 'alert' : 'status'}>
          <p>{t(isError ? 'Не удалось загрузить аяты' : !currentData || isFetching ? 'Загрузка аятов' : 'Аяты не найдены')}</p>
          {isError && <button className={styles.link} onClick={() => void refetch()}>{t('Повторить')}</button>}
        </div>
      )}

      {translationOnly && verses.length > 0 && (
        <TranslationText chapterId={chapterId} verses={verses} locale={translationLocale}
          translation={language.translationLanguage}
          activeVerse={verses.find(ayah => toolsFor(ayah).active)?.verse_key}
          pageStyle={pageStyle} textLook={textLook} pageInView={pageInView}
          toolsFor={toolsFor} onNeedMore={onNeedMore} />
      )}

      {!translationOnly && verses.map(ayah => {
        const { active, playing, loading, bookmarked, onPlay, onBookmark } = toolsFor(ayah)
        return (
          <AyahCardQuran key={ayah.id} {...ayah}
            translationLocale={translationLocale} playingWord={playingWord} onPlayWord={playWord}
            showTranslation={showTranslation} showTranscription={showTranscription}
            active={active} playing={playing} audioLoading={loading}
            bookmarked={bookmarked} onPlay={onPlay} onBookmark={onBookmark} />
        )
      })}

      {hasNextPage && (
        <div className={styles.status} ref={observerRef}>
          <button disabled={isFetching} className={styles.link} onClick={() => void fetchNextPage()}>
            {t(isFetchingNextPage ? 'Загрузка аятов' : 'Загрузить ещё аяты')}
          </button>
        </div>
      )}
      {verses.length > 0 && isError && (
        <div className={styles.status} role="alert">
          <p>{t('Не удалось загрузить аяты')}</p>
          {!hasNextPage && !hasPreviousPage && (
            <button className={styles.link} onClick={() => void refetch()}>{t('Повторить')}</button>
          )}
        </div>
      )}
      {verses.length > 0 && !hasNextPage && !isFetching && !isError && (
        <footer className={styles.status}>
          <p>{t('Конец суры')}</p>
          {chapterId < surahOptions.length && (
            <Link className={styles.link} to={`/${chapterId + 1}`} replace={!isWide}>
              {t('Следующая сура')} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
          <SectionLink className={styles.link} to={`/${ROUTE.READER}`}>{t('Все суры')}</SectionLink>
        </footer>
      )}

    </section>
  )
}
