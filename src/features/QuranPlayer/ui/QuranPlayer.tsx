import { ConfigProvider, Drawer, theme } from 'antd'
import { ListMusic, LoaderCircle, Pause, Play, Repeat2, SkipBack, SkipForward, Volume2, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useTranslation } from 'shared/hooks/useTranslation'
import { reciters } from 'features/QuranReader/constants/reciters'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import cover from 'assets/prayer-twilight.webp'
import { trackId, trackTitle, useQuranPlayer } from '../model/playerContext'
import { PlayerProgress } from './PlayerProgress'
import { PlayerTicker } from './PlayerTicker'
import { PlayerTrackPicker } from './PlayerTrackPicker'
import styles from './QuranPlayer.module.scss'

const VolumeControl = () => {
  const player = useQuranPlayer()
  const { t } = useTranslation()
  return (
    <label className={styles.volume}>
      <Volume2 size={20} aria-hidden="true" />
      <input aria-label={t('Громкость')} type="range" min={0} max={1} step={0.01}
        value={player.volume} onChange={event => player.setVolume(Number(event.target.value))} />
    </label>
  )
}

export const QuranPlayer = () => {
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const { current, queue, status } = player
  const miniVisible = !player.mainPlayerInView && !player.expanded
  const track = current ?? queue[0]
  const translation = useSelector((state: RootState) => state.language.lang.translationLanguage)
  const { currentData } = useGetVerseQuery({ verseKey: track?.kind === 'ayah' ? track.verseKey : '', translation },
    { skip: track?.kind !== 'ayah' })
  const verseText = currentData?.verse?.text_uthmani
  if (!track && !player.expanded) return null

  const label = track ? trackTitle(track, t) : t('Аудиоплеер')
  const reciter = track && track.kind !== 'word' ? reciters.find(item => item.value === track.reciter) : undefined
  const currentId = current ? trackId(current) : null
  const index = queue.findIndex(item => trackId(item) === currentId)
  const PlayerIcon = status === 'playing' ? Pause : status === 'loading' ? LoaderCircle : Play
  const action = t(status === 'playing' ? 'Пауза' : status === 'error' ? 'Повторить' : 'Воспроизвести')
  const meta = status === 'error' ? t('Не удалось воспроизвести аудио') : reciter ? t(reciter.label) : track ? t('Аудио слова') : ''

  const transport = (
    <div className={styles.transport}>
      <button type="button" className={styles.icon} aria-label={t('Предыдущая запись')}
        disabled={index <= 0} onClick={() => player.step(-1)}><SkipBack size={20} aria-hidden="true" /></button>
      <button type="button" className={styles.primary} aria-label={action} disabled={status === 'loading'}
        onClick={player.toggle}>
        <PlayerIcon size={21} className={status === 'loading' ? styles.spin : undefined} aria-hidden="true" />
      </button>
      <button type="button" className={styles.icon} aria-label={t('Следующая запись')}
        disabled={index >= queue.length - 1} onClick={() => player.step(1)}><SkipForward size={20} aria-hidden="true" /></button>
      <button type="button" className={styles.icon} aria-label={t('Повтор записи')}
        aria-pressed={player.repeat} onClick={() => player.setRepeat(!player.repeat)}><Repeat2 size={21} aria-hidden="true" /></button>
    </div>
  )

  return (
    <>
      {track && (
        <aside className={styles.bar} aria-label={t('Аудиоплеер')} data-quran-player
          data-visible={miniVisible} inert={!miniVisible} aria-hidden={!miniVisible}>
          <button type="button" className={styles.trackButton} aria-haspopup="dialog" onClick={() => player.setExpanded(true)}>
            <img className={styles.thumb} src={cover} alt="" />
            <span>
              <strong lang={track.kind === 'word' ? 'ar' : undefined}>{label}</strong>
              <span role={status === 'error' ? 'alert' : undefined}>{meta}</span>
            </span>
          </button>
          {transport}
          <div className={styles.barProgress}><PlayerProgress inline /></div>
          <div className={styles.barVolume}><VolumeControl /></div>
          <button type="button" className={`${styles.icon} ${styles.queueButton}`} aria-label={t('Очередь воспроизведения')}
            aria-haspopup="dialog" onClick={() => player.setExpanded(true)}><ListMusic size={22} aria-hidden="true" /></button>
          <button type="button" className={styles.icon} aria-label={t('Закрыть плеер')} onClick={player.clear}><X size={19} aria-hidden="true" /></button>
          {verseText && <PlayerTicker key={trackId(track)} text={verseText} playing={miniVisible && status === 'playing'} />}
        </aside>
      )}

      <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: {
        colorPrimary: '#3bddaa', colorBgElevated: '#10171a', colorText: '#f3f9f6',
      } }}>
        <Drawer title={t('Аудиоплеер')} open={player.expanded} onClose={() => player.setExpanded(false)}
          placement="bottom" height="min(87dvh, 49rem)" destroyOnHidden rootClassName={styles.drawer}>
          <div className={styles.panel}>
            {track && (
              <div className={styles.nowPlaying}>
                <img className={styles.art} src={cover} alt="" />
                <div className={styles.details}>
                  <h2 lang={track.kind === 'word' ? 'ar' : undefined}>{label}</h2>
                  <p role={status === 'error' ? 'alert' : undefined}>{meta}</p>
                  {verseText && <p className={styles.activeVerse} lang="ar" dir="rtl">{verseText}</p>}
                  <div className={styles.controls}>
                    {transport}
                    <VolumeControl />
                    <label className={styles.speed}>
                      <span>{t('Скорость')}</span>
                      <select value={player.speed} onChange={event => player.setSpeed(Number(event.target.value))}>
                        {[0.75, 1, 1.25, 1.5].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
                      </select>
                    </label>
                  </div>
                  <PlayerProgress />
                </div>
              </div>
            )}
            <PlayerTrackPicker />
            {queue.length > 0 && (
              <section>
                <h3>{t('Очередь воспроизведения')} ({queue.length})</h3>
                <ol className={styles.queue}>
                  {queue.map(item => {
                    const key = trackId(item)
                    return (
                      <li key={key} data-current={key === currentId || undefined}>
                        <button type="button" className={styles.queueTrack} onClick={() => player.toggleTrack(item)}
                          aria-current={key === currentId ? 'true' : undefined}>
                          {key === currentId && status === 'playing' ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                          <span>{trackTitle(item, t)}</span>
                        </button>
                        <button type="button" className={styles.icon}
                          aria-label={`${t('Удалить из очереди')} · ${trackTitle(item, t)}`}
                          onClick={() => player.remove(item)}><X size={17} aria-hidden="true" /></button>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )}
          </div>
        </Drawer>
      </ConfigProvider>
    </>
  )
}
