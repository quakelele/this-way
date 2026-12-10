import { useState } from 'react'
import { BookOpen, List } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { setLanguage } from 'app/store/slice/languageSlice'
import type { RootState } from 'app/store/store'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useStoredState } from 'shared/hooks/useStoredState'
import { DEFAULT_RECITER, READER_RECITER_KEY, useQuranPlayer } from 'features/QuranPlayer/model/playerContext'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { ROUTE } from 'shared/lib/constants'
import { Mushaf } from 'entities/Mushaf/ui/Mushaf/Mushaf'
import { ReaderControls } from '../ReaderControls/ReaderControls'
import { ReaderContent } from '../ReaderContent/ReaderContent'
import { surahOptions } from '../../constants/surahs'
import styles from './QuranReader.module.scss'

interface ChapterProps {
  chapterId: number
  targetVerse?: string
}

const ChapterReader = ({ chapterId, targetVerse }: ChapterProps) => {
  const [reciter, setReciter] = useStoredState(READER_RECITER_KEY, DEFAULT_RECITER)
  const [showTranscription, setShowTranscription] = useStoredState('quran-show-transcription', false)
  const [showMushaf, setShowMushaf] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const language = useSelector((state: RootState) => state.language.lang)
  const player = useQuranPlayer()
  const { currentData: catalog } = useGetSurahListByLanguageQuery({ localLanguage: language.localLanguage }, { skip: !showMushaf })
  const playingWord = player.current?.kind === 'word' && player.status === 'playing' ? player.current.wordId : null
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <main className={styles.main} data-reading-page>
      <ReaderControls
        chapterId={chapterId}
        reciter={reciter}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        language={language}
        showTranscription={showTranscription}
        showMushaf={showMushaf}
        onChapterChange={id => {
          if (id === chapterId) return
          navigate(`/${id}`)
        }}
        onReciterChange={setReciter}
        onTranslationChange={value => dispatch(setLanguage({ translationLanguage: value }))}
        onTajweedChange={value => dispatch(setLanguage({ isTajweedEnabled: value }))}
        onShowTranslationChange={value => dispatch(setLanguage({ isVisibleTrans: value }))}
        onShowTranscriptionChange={setShowTranscription}
      />
      <div className={styles.viewModes} role="group" aria-label={t('Режим чтения')}>
        <button type="button" aria-pressed={!showMushaf} onClick={() => setShowMushaf(false)}>
          <List size={17} aria-hidden="true" /> {t('Аяты')}
        </button>
        <button type="button" aria-pressed={showMushaf} onClick={() => setShowMushaf(true)}>
          <BookOpen size={17} aria-hidden="true" /> {t('Мусхаф')}
        </button>
      </div>
      {showMushaf ? (
        <Mushaf chapterId={chapterId} chapters={catalog?.chapters} playingWord={playingWord}
          onPlayWord={word => {
            if (word.audio_url) player.toggleTrack({
              kind: 'word', wordId: word.id, text: word.text_uthmani, url: word.audio_url,
            })
          }} />
      ) : (
        <ReaderContent
          chapterId={chapterId}
          reciter={reciter}
          targetVerse={targetVerse}
          showTranslation={!!language.isVisibleTrans}
          showTranscription={showTranscription}
          language={language}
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
