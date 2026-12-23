import { useEffect, useState } from 'react'
import { useQuranPlayer } from './playerContext'

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const useAudioTime = () => {
  const { audioRef } = useQuranPlayer()
  const [progress, setProgress] = useState({ time: 0, duration: 0 })

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const events = ['timeupdate', 'durationchange', 'emptied', 'loadedmetadata']
    const sync = () => setProgress({
      time: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    })
    sync()
    events.forEach(event => audio.addEventListener(event, sync))
    return () => events.forEach(event => audio.removeEventListener(event, sync))
  }, [audioRef])

  return { ...progress, fill: progress.duration ? Math.min(1, progress.time / progress.duration) : 0, audioRef }
}
