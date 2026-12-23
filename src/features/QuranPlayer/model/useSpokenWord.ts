import { useEffect, useState } from 'react'
import { skipToken } from '@reduxjs/toolkit/query'
import { useGetRecitationQuery } from 'features/QuranReader/api/quranApi'
import { reciterId } from 'features/QuranReader/constants/reciters'
import { useQuranPlayer } from './playerContext'

/** Position in the ayah of the word the reciter is saying, or null when nothing is to be shown. */
export const useSpokenWord = (enabled: boolean) => {
  const { audioRef, current, status, highlightWords } = useQuranPlayer()
  const ayah = enabled && highlightWords && current?.kind === 'ayah' ? current : null
  const recording = ayah && reciterId(ayah.reciter)
  const { currentData } = useGetRecitationQuery(recording
    ? { chapterId: Number(ayah.verseKey.split(':')[0]), reciterId: recording }
    : skipToken)
  const words = ayah && recording ? currentData?.[ayah.verseKey]?.words : undefined
  const [position, setPosition] = useState<number | null>(null)

  useEffect(() => {
    const audio = audioRef.current
    if (!words || !audio || (status !== 'playing' && status !== 'paused')) {
      setPosition(null)
      return
    }
    let frame = 0
    const sync = () => {
      const time = audio.currentTime * 1000
      // The word stays lit through the pause after it. A few words are listed out of order.
      let latest: { position: number; start: number } | null = null
      for (const word of words) {
        if (word.start <= time && (!latest || word.start >= latest.start)) latest = word
      }
      setPosition(latest?.position ?? null)
      // `timeupdate` comes four times a second, which is too rare for short words.
      if (status === 'playing') frame = requestAnimationFrame(sync)
    }
    sync()
    // The position can be moved by hand while the sound is paused.
    audio.addEventListener('seeked', sync)
    return () => {
      cancelAnimationFrame(frame)
      audio.removeEventListener('seeked', sync)
    }
  }, [audioRef, words, status])

  return words ? position : null
}
