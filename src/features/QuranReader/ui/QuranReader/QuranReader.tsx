import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { setLanguage } from 'app/store/slice/languageSlice'
import type { RootState } from 'app/store/store'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useStoredState } from 'shared/hooks/useStoredState'
import { DEFAULT_RECITER, READER_RECITER_KEY, useWordAudio } from 'features/QuranPlayer/model/playerContext'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { ROUTE } from 'shared/lib/constants'
import { Mushaf } from 'entities/Mushaf/ui/Mushaf/Mushaf'
import { useLazyGetVerseQuery } from '../../api/quranApi'
import { useArabicScale } from '../../hooks/useArabicScale'
import { ReaderControls } from '../ReaderControls/ReaderControls'
import type { ReaderPanel } from '../ReaderControls/ReaderControls'
import { ReaderContent } from '../ReaderContent/ReaderContent'
import { surahOptions } from '../../constants/surahs'
import { ayahPath, isMushafPage, mushafPath, saveReadingPosition } from '../../lib/readingPosition'
import type { ReadingPosition } from '../../lib/readingPosition'
import styles from './QuranReader.module.scss'

interface ChapterProps {
  chapterId: number
  targetVerse?: string
}

const ChapterReader = ({ chapterId, targetVerse }: ChapterProps) => {
  const [reciter, setReciter] = useStoredState(READER_RECITER_KEY, DEFAULT_RECITER)
  const [showTranscription, setShowTranscription] = useStoredState('quran-show-transcription', false)
  const [params] = useSearchParams()
  const showMushaf = params.get('view') === 'mushaf'
  const pageParam = Number(params.get('page'))
  const mushafPage = isMushafPage(pageParam) ? pageParam : undefined
  // The verse on screen, with its mushaf page, so that switching the view keeps the place.
  const position = useRef<ReadingPosition | null>(targetVerse ? { verseKey: targetVerse } : null)
  const addressTimer = useRef<number | undefined>(undefined)
  const [panel, setPanel] = useState<ReaderPanel>(null)
  const language = useSelector((state: RootState) => state.language.lang)
  const { playingWord, playWord } = useWordAudio()
  const { scale, setScale, style } = useArabicScale()
  const [getVerse] = useLazyGetVerseQuery()
  const { currentData: catalog } = useGetSurahListByLanguageQuery({ localLanguage: language.localLanguage }, { skip: !showMushaf })
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const onAyahInView = useCallback((verseKey: string, page: number) => {
    position.current = { verseKey, page }
    // A surah that was only opened must not replace the saved place.
    if (window.scrollY > 40) saveReadingPosition({ verseKey })
    // The address follows the reading, so that a reload opens this verse and not the last
    // one jumped to. The router is not told: for it a new address is a new jump.
    window.clearTimeout(addressTimer.current)
    addressTimer.current = window.setTimeout(() => {
      window.history.replaceState(window.history.state, '', ayahPath(verseKey))
    }, 250)
  }, [])

  // The view that replaces the ayahs has an address of its own.
  useEffect(() => () => window.clearTimeout(addressTimer.current), [showMushaf])

  const onMushafPageLoaded = useCallback((page: number, verseKeys: string[]) => {
    const previous = position.current?.verseKey
    const verseKey = verseKeys.find(key => key === previous) ??
      verseKeys.find(key => key.startsWith(`${chapterId}:`)) ?? verseKeys[0]
    if (!verseKey) return
    position.current = { verseKey, page }
    if (mushafPage) saveReadingPosition({ verseKey, page })
    const chapter = verseKey.split(':')[0]
    if (Number(chapter) !== chapterId) navigate(mushafPath(chapter, page), { replace: true })
  }, [chapterId, mushafPage, navigate])

  const onViewChange = (mushaf: boolean) => {
    if (mushaf === showMushaf) return
    const place = position.current
    if (mushaf) navigate(mushafPath(chapterId, place?.page, place?.verseKey), { replace: true })
    else navigate(place ? ayahPath(place.verseKey) : `/${chapterId}`, { replace: true })
  }

  const onJump = async (chapter: number, verse: number) => {
    const verseKey = `${chapter}:${verse}`
    if (showMushaf) {
      const { data } = await getVerse({ verseKey, translation: language.translationLanguage }, true)
      if (!data?.verse) return false
      navigate(mushafPath(chapter, data.verse.page_number, verseKey))
    } else {
      navigate(ayahPath(verseKey))
    }
    setPanel(null)
    return true
  }

  return (
    <main className={styles.main} style={style} data-reading-page>
      <ReaderControls
        chapterId={chapterId}
        reciter={reciter}
        panel={panel}
        onPanelChange={setPanel}
        arabicScale={scale}
        onArabicScaleChange={setScale}
        language={language}
        showTranscription={showTranscription}
        showMushaf={showMushaf}
        onViewChange={onViewChange}
        onJump={onJump}
        onPageJump={page => { setPanel(null); navigate(mushafPath(chapterId, page)) }}
        onReciterChange={setReciter}
        onTranslationChange={value => dispatch(setLanguage({ translationLanguage: value }))}
        onTajweedChange={value => dispatch(setLanguage({ isTajweedEnabled: value }))}
        onShowTranslationChange={value => dispatch(setLanguage({ isVisibleTrans: value }))}
        onShowTranscriptionChange={setShowTranscription}
      />
      {showMushaf ? (
        <Mushaf chapterId={chapterId} chapters={catalog?.chapters} playingWord={playingWord}
          page={mushafPage} onPageLoaded={onMushafPageLoaded}
          onPageChange={page => navigate(mushafPath(chapterId, page), { replace: true })}
          targetVerse={targetVerse} onPlayWord={playWord} />
      ) : (
        <ReaderContent
          chapterId={chapterId}
          reciter={reciter}
          targetVerse={targetVerse}
          showTranslation={!!language.isVisibleTrans}
          showTranscription={showTranscription}
          language={language}
          onAyahInView={onAyahInView}
        />
      )}
    </main>
  )
}

export const QuranReader = () => {
  const { id = '' } = useParams()
  const { hash } = useLocation()
  const { t } = useTranslation()
  const chapterId = /^\d+$/.test(id) ? Number(id) : NaN
  const valid = chapterId >= 1 && chapterId <= surahOptions.length
  const target = /^#ayah-(\d+:\d{1,3})$/.exec(hash)?.[1]
  const targetVerse = target?.startsWith(`${chapterId}:`) ? target : undefined

  if (!valid) {
    return (
      <main className={styles.missing} data-reading-page>
        <h1>{t('Сура не найдена')}</h1>
        <Link to={`/${ROUTE.READER}`}>{t('Все суры')}</Link>
      </main>
    )
  }

  return <ChapterReader key={`${chapterId}:${targetVerse ?? ''}`} chapterId={chapterId} targetVerse={targetVerse} />
}
