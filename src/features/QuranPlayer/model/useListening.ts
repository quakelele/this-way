import { useState } from 'react'
import { reciters } from 'features/QuranReader/constants/reciters'
import { ayahCount } from 'features/QuranReader/lib/ayahNumber'
import { useStoredState } from 'shared/hooks/useStoredState'
import { readListeningPosition } from '../lib/listeningPosition'
import { readReaderReciter, READER_RECITER_KEY, useQuranPlayer, useSurahInPlayer } from './playerContext'

/** The surah of the listening page: the one in the player, or the last one that was in it. */
export const useListening = () => {
  const player = useQuranPlayer()
  const [stored, setReciter] = useStoredState(READER_RECITER_KEY, readReaderReciter())
  const reciter = reciters.some(item => item.value === stored) ? stored : reciters[0].value
  const [last] = useState(() => readListeningPosition()?.verseKey)
  // Kept after the player is closed, so that the page does not jump back to an older place.
  const [chosen, setChosen] = useState<string | null>(null)

  const surahInPlayer = useSurahInPlayer()
  const live = surahInPlayer?.track.kind === 'ayah' ? surahInPlayer.track : undefined
  if (live && live.verseKey !== chosen) setChosen(live.verseKey)

  const place = live?.verseKey ?? chosen ?? last
  const verseKey = place ?? '1:1'
  const [chapterId, verse] = verseKey.split(':').map(Number)
  const status = live && surahInPlayer ? surahInPlayer.status : 'idle'
  const playing = status === 'playing'

  return {
    player, reciter, live, status, playing, chapterId, verse, verseKey,
    /** False until something has been listened to. */
    started: !!place,
    count: ayahCount(chapterId),
    toggle: () => {
      if (live && live.reciter === reciter) player.toggleTrack(live)
      else player.playChapterFrom(chapterId, reciter, verse)
    },
    onReciterChange: (value: string) => {
      setReciter(value)
      if (playing) player.playChapterFrom(chapterId, value, verse)
    },
  }
}
