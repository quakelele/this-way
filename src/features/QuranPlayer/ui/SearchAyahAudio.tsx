import { AudioButton } from 'shared/ui/AudioButton/AudioButton'
import { useTranslation } from 'shared/hooks/useTranslation'
import { readReaderReciter, trackId, useQuranPlayer } from '../model/playerContext'

export const SearchAyahAudio = ({ verseKey }: { verseKey: string }) => {
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const track = { kind: 'ayah', verseKey, reciter: readReaderReciter() } as const
  const active = player.current !== null && trackId(player.current) === trackId(track)
  const playing = active && player.status === 'playing'
  const loading = active && player.status === 'loading'

  return (
    <AudioButton type="play" size={2.75} isActive={playing} isLoading={loading} disabled={loading}
      onClick={() => player.toggleTrack(track)}
      title={`${t(playing ? 'Пауза' : 'Воспроизвести')} · ${verseKey}`} />
  )
}
