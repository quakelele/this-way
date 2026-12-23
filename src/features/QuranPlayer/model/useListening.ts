import { useState } from 'react'
import { ayahCount } from 'features/QuranReader/lib/ayahNumber'
import { readListeningPosition } from '../lib/listeningPosition'
import { useQuranPlayer, useSurahInPlayer } from './playerContext'

/** The surah of the listening page: the one in the player, or the last one that was in it. */
export const useListening = () => {
  const player = useQuranPlayer()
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
    player, reciter: player.voice, live, status, playing, chapterId, verse, verseKey,
    /** False until something has been listened to. */
    started: !!place,
    count: ayahCount(chapterId),
    toggle: () => {
      if (live) player.toggleTrack(live)
      else player.playChapterFrom(chapterId, verse)
    },
    onReciterChange: player.setReciter,
  }
}
