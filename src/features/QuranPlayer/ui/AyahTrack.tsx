import { useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useAudioTime } from '../model/useAudioTime'
import styles from './AyahTrack.module.scss'

interface AyahTrackProps {
  verse: number
  count: number
  /** The sound in the player belongs to this ayah. */
  live: boolean
  onPick: (verse: number) => void
}

/** With more ayahs than this the parts would be thinner than the gaps between them. */
const MAX_PARTS = 20

/** The whole surah in a short line, a part for each ayah: a press goes to the ayah. */
export const AyahTrack = ({ verse, count, live, onPick }: AyahTrackProps) => {
  const { t } = useTranslation()
  const { fill } = useAudioTime()
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? verse

  const verseOf = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    return Math.min(count, Math.max(1, Math.floor((event.clientX - left) / width * count) + 1))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowRight: verse + 1, ArrowUp: verse + 1, ArrowLeft: verse - 1, ArrowDown: verse - 1, Home: 1, End: count }[event.key]
    if (next === undefined) return
    event.preventDefault()
    if (next >= 1 && next <= count && next !== verse) onPick(next)
  }
  const partOf = (ayah: number) => ayah < shown ? 1 : ayah > shown ? 0 : draft === null && live ? fill : 0

  return (
    <div className={styles.track} style={{ '--count': count } as CSSProperties}>
      <strong>{t('Аят')} {shown} {t('из')} {count}</strong>
      <div className={styles.line} role="slider" tabIndex={0} aria-label={t('Аят')}
        aria-valuemin={1} aria-valuemax={count} aria-valuenow={shown} aria-valuetext={`${shown} ${t('из')} ${count}`}
        onKeyDown={onKeyDown}
        onPointerDown={event => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDraft(verseOf(event))
        }}
        onPointerMove={event => { if (draft !== null) setDraft(verseOf(event)) }}
        onPointerUp={event => {
          if (draft === null) return
          setDraft(null)
          const picked = verseOf(event)
          if (picked !== verse) onPick(picked)
        }}
        onPointerCancel={() => setDraft(null)}>
        {count > MAX_PARTS
          ? <i><i style={{ width: `${(shown - 1 + partOf(shown)) / count * 100}%` }} /></i>
          : Array.from({ length: count }, (_, index) => (
            <i key={index} data-now={index + 1 === shown || undefined}><i style={{ width: `${partOf(index + 1) * 100}%` }} /></i>
          ))}
      </div>
    </div>
  )
}
