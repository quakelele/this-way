import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Volume1, Volume2, VolumeX } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useQuranPlayer } from '../model/playerContext'
import styles from './QuranPlayer.module.scss'

/** Small and grey on purpose: it is set once, and must not look like the timeline. `accent`: there is no timeline beside it. */
export const PlayerVolume = ({ accent = false }: { accent?: boolean }) => {
  const { t } = useTranslation()
  const { volume, setVolume } = useQuranPlayer()
  const beforeMute = useRef(1)
  const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const label = t(volume === 0 ? 'Включить звук' : 'Выключить звук')

  const toggleMute = () => {
    if (volume > 0) beforeMute.current = volume
    setVolume(volume > 0 ? 0 : beforeMute.current)
  }

  return (
    <div className={styles.volume} data-accent={accent || undefined}>
      <button type="button" className={styles.icon} aria-label={label} title={label} onClick={toggleMute}>
        <Icon size={19} aria-hidden="true" />
      </button>
      <input aria-label={t('Громкость')} type="range" min={0} max={1} step={0.01} value={volume}
        aria-valuetext={`${Math.round(volume * 100)}%`}
        style={{ '--fill': `${volume * 100}%` } as CSSProperties}
        onChange={event => setVolume(Number(event.target.value))} />
    </div>
  )
}
