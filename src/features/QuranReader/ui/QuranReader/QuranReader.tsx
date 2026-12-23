import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Pause, Play } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { setLanguage } from 'app/store/slice/languageSlice'
import type { RootState } from 'app/store/store'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { useTranslation } from 'shared/hooks/useTranslation'
import { holdBars } from 'shared/hooks/useVisibleInScroll'
import { useStoredState } from 'shared/hooks/useStoredState'
import { spokenTranslation } from 'features/QuranReader/constants/reciters'
import { useQuranPlayer, useWordAudio } from 'features/QuranPlayer/model/playerContext'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { SurahPanel } from 'features/SurahList/ui/SurahPanel/SurahPanel'
import { ROUTE } from 'shared/lib/constants'
import { Mushaf } from 'entities/Mushaf/ui/Mushaf/Mushaf'
import { useLazyGetVerseQuery } from '../../api/quranApi'
import { useTextSize } from '../../hooks/useTextSize'
import { ReaderControls } from '../ReaderControls/ReaderControls'
import type { ReaderPanel, ReaderView } from '../ReaderControls/ReaderControls'
import { ReaderContent } from '../ReaderContent/ReaderContent'
import { surahOptions } from '../../constants/surahs'
import { ayahPath, isMushafPage, mushafPath, saveReadingPosition } from '../../lib/readingPosition'
import { pageStyleOf } from '../../lib/pageStyles'
import type { ReadingPosition } from '../../lib/readingPosition'
import styles from './QuranReader.module.scss'

interface ChapterProps {
  chapterId: number
  targetVerse?: string
}

const ChapterReader = ({ chapterId, targetVerse }: ChapterProps) => {
  const [showTranscription, setShowTranscription] = useStoredState('quran-show-transcription', false)
  const [translationOnly, setTranslationOnly] = useStoredState('quran-translation-only', false)
  const [storedPageStyle, setPageStyle] = useStoredState<string>('quran-page-style', '')
  const pageStyle = pageStyleOf(storedPageStyle)
  const [params] = useSearchParams()
  const showMushaf = params.get('view') === 'mushaf'
  const pageParam = Number(params.get('page'))
  const mushafPage = isMushafPage(pageParam) ? pageParam : undefined
  // The verse on screen, with its mushaf page, so that switching the view keeps the place.
  const position = useRef<ReadingPosition | null>(targetVerse ? { verseKey: targetVerse } : null)
  const addressTimer = useRef<number | undefined>(undefined)
  const [panel, setPanel] = useState<ReaderPanel>(null)
  const [cleanMushaf, setCleanMushaf] = useState(false)
  const language = useSelector((state: RootState) => state.language.lang)
  const { playingWord, playWord } = useWordAudio()
  const player = useQuranPlayer()
  const { t } = useTranslation()
  const recited = player.current?.kind === 'ayah' && player.status !== 'error' ? player.current.verseKey : undefined
  const recitingChapter = !!recited?.startsWith(`${chapterId}:`) && player.chapterSequence?.chapterId === chapterId
  const isWide = useMediaQuery('(min-width: 1024px)')
  const textSize = useTextSize()
  // The translation is read aloud in the language of the site each time its view is opened.
  // Another voice can be chosen there, but it is forgotten together with the view.
  const { setViewReciter } = player
  const spoken = translationOnly && !showMushaf ? spokenTranslation(language.localLanguage) : null
  useEffect(() => {
    setViewReciter(spoken)
    return () => setViewReciter(null)
  }, [spoken, setViewReciter])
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

  const openJump = useCallback(() => setPanel('jump'), [])

  const onMushafPageLoaded = useCallback((page: number, verseKeys: string[]) => {
    const previous = position.current?.verseKey
    const verseKey = verseKeys.find(key => key === targetVerse) ?? verseKeys.find(key => key === previous) ??
      verseKeys.find(key => key.startsWith(`${chapterId}:`)) ?? verseKeys[0]
    if (!verseKey) return
    position.current = { verseKey, page }
    if (mushafPage) saveReadingPosition({ verseKey, page })
    const chapter = verseKey.split(':')[0]
    if (Number(chapter) !== chapterId) navigate(mushafPath(chapter, page), { replace: true })
  }, [chapterId, mushafPage, navigate, targetVerse])

  const onPageChange = useCallback((page: number) => {
    navigate(mushafPath(chapterId, page), { replace: true })
  }, [chapterId, navigate])

  const view: ReaderView = showMushaf ? 'mushaf' : translationOnly ? 'translation' : 'ayahs'
  const onViewChange = (next: ReaderView) => {
    if (next === view) return
    const place = position.current
    if (next !== 'mushaf') setTranslationOnly(next === 'translation')
    if (next !== 'mushaf' && !showMushaf) return
    if (next === 'mushaf') navigate(mushafPath(chapterId, place?.page, place?.verseKey), { replace: true })
    else navigate(place ? ayahPath(place.verseKey) : `/${chapterId}`, { replace: true })
  }

  // The text changes its height with its look, so the ayah being read is put back.
  const look = `${translationOnly} ${pageStyle}`
  const shownLook = useRef(look)
  useLayoutEffect(() => {
    if (shownLook.current === look) return
    shownLook.current = look
    if (window.scrollY > 40 && position.current) {
      holdBars()
      document.getElementById(`ayah-${position.current.verseKey}`)?.scrollIntoView({ block: 'start' })
    }
  }, [look])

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
    <main className={styles.main} style={textSize.style} data-reading-page>
      <ReaderControls
        chapterId={chapterId}
        panel={panel}
        onPanelChange={setPanel}
        view={view}
        onViewChange={onViewChange}
        onJump={onJump}
        onPageJump={page => { setPanel(null); navigate(mushafPath(chapterId, page)) }}
        settings={{
          textSize, language, showTranscription, translationOnly, reciter: player.voice,
          pageStyle, onPageStyleChange: setPageStyle,
          onReciterChange: player.setReciter,
          onTranslationChange: value => dispatch(setLanguage({ translationLanguage: value })),
          onTajweedChange: value => dispatch(setLanguage({ isTajweedEnabled: value })),
          onShowTranslationChange: value => dispatch(setLanguage({ isVisibleTrans: value })),
          onShowTranscriptionChange: setShowTranscription,
        }}
      />
      {showMushaf ? (
        <Mushaf chapterId={chapterId} chapters={catalog?.chapters} playingWord={playingWord}
          page={mushafPage} onPageLoaded={onMushafPageLoaded}
          onPageChange={onPageChange} recitedVerse={recited}
          targetVerse={targetVerse} onPlayWord={playWord} onPartsClick={openJump}
          action={(
            <button type="button" className={styles.listen} disabled={player.status === 'loading'} onClick={() => {
              if (recitingChapter) player.toggle()
              else player.playChapterFrom(chapterId, Number(position.current?.verseKey.split(':')[1] ?? 1))
            }}>
              {recitingChapter && player.status === 'playing'
                ? <><Pause size={16} aria-hidden="true" /> {t('Пауза')}</>
                : <><Play size={16} aria-hidden="true" /> {t(recitingChapter ? 'Продолжить' : isWide ? 'Слушать с этой страницы' : 'Слушать')}</>}
            </button>
          )}
          clean={cleanMushaf} onCleanChange={setCleanMushaf} />
      ) : (
        <ReaderContent
          chapterId={chapterId}
          targetVerse={targetVerse}
          showTranslation={!!language.isVisibleTrans}
          showTranscription={showTranscription}
          translationOnly={translationOnly}
          pageStyle={pageStyle}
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
  const [params] = useSearchParams()
  const showMushaf = params.get('view') === 'mushaf'
  const isWide = useMediaQuery('(min-width: 1024px)')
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

  return (
    <>
      {isWide && (
        <nav className={styles.side} aria-label={t('Все суры')} data-surah-side>
          <SurahPanel searchLabel={t('Найти суру')} current={chapterId}
            hrefFor={chapter => showMushaf ? mushafPath(chapter) : `/${chapter}`}
            renderEnd={surah => <span lang="ar" dir="rtl">{surah.name_arabic}</span>} />
        </nav>
      )}
      {/* The mushaf goes on from surah to surah: its pages are turned, not built anew. */}
      <ChapterReader key={showMushaf ? 'mushaf' : `${chapterId}:${targetVerse ?? ''}`} chapterId={chapterId} targetVerse={targetVerse} />
    </>
  )
}
