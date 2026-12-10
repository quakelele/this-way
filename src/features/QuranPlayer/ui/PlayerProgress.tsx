import { useEffect, useState } from 'react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useQuranPlayer } from '../model/playerContext'
import styles from './QuranPlayer.module.scss'

const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const PlayerProgress = ({ inline = false }: { inline?: boolean }) => {
  const { audioRef } = useQuranPlayer()
  const { t } = useTranslation()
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

  return (
    <div className={`${styles.progress} ${inline ? styles.inlineProgress : ''}`}>
      <span>{formatTime(progress.time)}</span>
      <input type="range" min={0} max={progress.duration || 1}
        value={Math.min(progress.time, progress.duration)} step={0.1}
        disabled={!progress.duration} aria-label={t('Позиция воспроизведения')}
        onChange={event => {
          if (audioRef.current) audioRef.current.currentTime = Number(event.target.value)
        }} />
      <span>{formatTime(progress.duration)}</span>
    </div>
  )
}
