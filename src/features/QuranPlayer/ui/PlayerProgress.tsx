import type { CSSProperties } from 'react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { formatTime, useAudioTime } from '../model/useAudioTime'
import styles from './PlayerProgress.module.scss'

/** `idle`: a tapped word is using the audio element, so its time does not belong here. */
export const PlayerProgress = ({ idle = false }: { idle?: boolean }) => {
  const { t } = useTranslation()
  const audio = useAudioTime()
  const { time, duration, fill } = idle ? { time: 0, duration: 0, fill: 0 } : audio

  return (
    <div className={styles.progress}>
      <input type="range" min={0} max={duration || 1} value={Math.min(time, duration)} step={0.1}
        disabled={!duration} aria-label={t('Позиция воспроизведения')}
        aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
        style={{ '--fill': `${fill * 100}%` } as CSSProperties}
        onChange={event => {
          if (audio.audioRef.current) audio.audioRef.current.currentTime = Number(event.target.value)
        }} />
      <span>{formatTime(time)}</span>
      <span>{formatTime(duration)}</span>
    </div>
  )
}

/** The thin line of the mini player: it only shows the position. */
export const PlayerLine = () => {
  const { fill } = useAudioTime()
  return <i className={styles.line} style={{ transform: `scaleX(${fill})` }} aria-hidden="true" />
}
