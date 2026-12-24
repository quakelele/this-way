import { useEffect, useRef, useState } from 'react'
import { ConfigProvider, Drawer } from 'antd'
import { ChevronDown, Pause, Play, Repeat1, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import { reciters } from 'features/QuranReader/constants/reciters'
import eveningCover from 'assets/prayer-twilight.webp'
import morningCover from 'assets/prayer-morning.webp'
import { isTransient, trackId, trackTitle, useQuranPlayer } from '../model/playerContext'
import type { QuranTrack } from '../model/playerContext'
import { useSheetDrag } from '../lib/useSheetDrag'
import { PlayerLine, PlayerProgress } from './PlayerProgress'
import { CloseIcon, MainIcon, NextIcon, PreviousIcon, QueueIcon } from './PlayerIcons'
import { PlayerVolume } from './PlayerVolume'
import { PlayerTrackPicker } from './PlayerTrackPicker'
import styles from './QuranPlayer.module.scss'

const SPEEDS = [0.75, 1, 1.25, 1.5]

const PlayerQueue = ({ playing, currentId }: { playing: boolean; currentId: string | null }) => {
  const { t } = useTranslation()
  const player = useQuranPlayer()
  const currentRow = useRef<HTMLLIElement>(null)

  useEffect(() => { currentRow.current?.scrollIntoView({ block: 'center' }) }, [currentId])

  if (!player.queue.length) return <p className={styles.empty}>{t('Очередь пуста')}</p>
  return (
    <>
      <ol className={styles.list}>
        {player.queue.map(item => {
          const key = trackId(item)
          const current = key === currentId
          return (
            <li key={key} ref={current ? currentRow : undefined} data-current={current || undefined}>
              <button type="button" className={styles.row} onClick={() => player.toggleTrack(item)}
                aria-current={current ? 'true' : undefined}>
                {current && playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                <span>{trackTitle(item, t)}</span>
              </button>
              {/* The ayahs of a surah play as a whole, so they have no button of their own. */}
              {(item.kind === 'surah' || !player.chapterSequence) && (
                <button type="button" className={styles.icon} onClick={() => player.remove(item)}
                  aria-label={`${t('Удалить из очереди')} · ${trackTitle(item, t)}`}>
                  <X size={17} aria-hidden="true" />
                </button>
              )}
            </li>
          )
        })}
      </ol>
      <button type="button" className={styles.clear} onClick={player.clear}>{t('Очистить очередь')}</button>
    </>
  )
}

export const QuranPlayer = () => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20', colorText: '#f4eeea' })
  const isLight = useSelector((state: RootState) => state.theme.mode) === 'light'
  const player = useQuranPlayer()
  const { current, queue, interrupted } = player
  const [tab, setTab] = useState<'queue' | 'pick'>('queue')
  useBackToClose(player.expanded, () => player.setExpanded(false))
  const drag = useSheetDrag(() => player.setExpanded(false))

  // A word or a name lasts a second and is highlighted on the page. Meanwhile the player
  // keeps showing what it was playing before, and only speaks up when the sound fails.
  const aside = current !== null && isTransient(current) && player.status !== 'error'
  const track: QuranTrack | undefined = (aside ? interrupted?.track : current) ?? queue[0]
  const status = aside ? 'paused' : player.status
  const miniVisible = !!track && !player.mainPlayerInView && !player.expanded
  if (!track && !player.expanded) return null

  const cover = isLight ? morningCover : eveningCover
  const currentId = track ? trackId(track) : null
  const index = queue.findIndex(item => trackId(item) === currentId)
  const reciter = track && 'reciter' in track ? reciters.find(item => item.value === track.reciter) : undefined
  const isArabicTitle = !!track && isTransient(track)
  const [title, verse] = track ? trackTitle(track, t).split(' · ') : [t('Аудиоплеер')]
  const meta = status === 'error'
    ? t('Не удалось воспроизвести аудио')
    : [verse && `${t('Аят')} ${verse.split(':')[1]}`, reciter && t(reciter.label)].filter(Boolean).join(' · ')
  const slimTitle = status === 'error' ? meta
    : verse ? `${title}, ${t('Аят').toLowerCase()} ${verse.split(':')[1]}` : title
  const action = t(status === 'playing' ? 'Пауза' : status === 'error' ? 'Повторить' : 'Воспроизвести')
  const toggle = () => {
    if (aside && track) player.toggleTrack(track)
    else player.toggle()
  }
  const play = (position: number) => { if (queue[position]) player.toggleTrack(queue[position]) }
  const activeTab = track && tab === 'queue' ? 'queue' : 'pick'

  const main = (size: number) => (
    <button type="button" className={styles.primary} aria-label={action} disabled={status === 'loading'} onClick={toggle}>
      <MainIcon size={size} playing={status === 'playing'} loading={status === 'loading'} spin={styles.spin} />
    </button>
  )
  const previous = (
    <button type="button" className={styles.icon} aria-label={t('Предыдущая запись')} disabled={index <= 0}
      onClick={() => play(index - 1)}><PreviousIcon size={22} /></button>
  )
  const next = (
    <button type="button" className={styles.icon} aria-label={t('Следующая запись')}
      disabled={index < 0 || index >= queue.length - 1}
      onClick={() => play(index + 1)}><NextIcon size={22} /></button>
  )
  const heading = (
    <span className={styles.heading}>
      <strong lang={isArabicTitle ? 'ar' : undefined}>{title}</strong>
      <span role={status === 'error' ? 'alert' : undefined}>{meta}</span>
    </span>
  )

  return (
    <>
      {track && (
        <aside className={styles.bar} aria-label={t('Аудиоплеер')} data-quran-player
          data-visible={miniVisible} inert={!miniVisible} aria-hidden={!miniVisible}>
          <button type="button" className={styles.trackButton} aria-haspopup="dialog" onClick={() => player.setExpanded(true)}>
            <img className={styles.touch} src={cover} alt="" />
            <span className={styles.touch}>{heading}</span>
            <strong className={`${styles.slimHeading} ${styles.desk}`} lang={isArabicTitle ? 'ar' : undefined}
              role={status === 'error' ? 'alert' : undefined}>{slimTitle}</strong>
          </button>
          {previous}
          {main(20)}
          {next}
          {/* Under a finger it can be closed only on a pause, so that a tap beside the pause does not end the listening. */}
          {status === 'playing' || status === 'loading' ? (
            <button type="button" className={`${styles.icon} ${styles.touch}`} aria-label={t('Очередь')} aria-haspopup="dialog"
              onClick={() => { setTab('queue'); player.setExpanded(true) }}>
              <QueueIcon size={22} />
            </button>
          ) : (
            <button type="button" className={`${styles.icon} ${styles.close} ${styles.touch}`} aria-label={t('Закрыть плеер')} onClick={player.clear}>
              <CloseIcon size={22} />
            </button>
          )}
          <button type="button" className={`${styles.icon} ${styles.close} ${styles.desk}`} aria-label={t('Закрыть плеер')} onClick={player.clear}>
            <CloseIcon size={18} />
          </button>
          {!aside && <PlayerLine />}
        </aside>
      )}

      <ConfigProvider theme={antdTheme}>
        <Drawer open={player.expanded} onClose={() => player.setExpanded(false)} placement="bottom"
          height="min(92dvh, 46rem)" closable={false} destroyOnHidden rootClassName={styles.drawer}
          aria-label={t('Аудиоплеер')}>
          <div className={styles.panel}>
            <div className={styles.grip} {...drag}>
              <i aria-hidden="true" />
              <h2>{t('Аудиоплеер')}</h2>
              <PlayerVolume />
              <button type="button" className={styles.icon} aria-label={t('Свернуть плеер')}
                onClick={() => player.setExpanded(false)}><ChevronDown size={24} aria-hidden="true" /></button>
            </div>

            {track && (
              <section className={styles.nowPlaying}>
                <div className={styles.trackInfo}>
                  <img src={cover} alt="" />
                  {heading}
                </div>
                <PlayerProgress idle={aside} />
                <div className={styles.transport}>
                  <select className={styles.speed} aria-label={t('Скорость')} value={player.speed}
                    onChange={event => player.setSpeed(Number(event.target.value))}>
                    {SPEEDS.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
                  </select>
                  {previous}
                  {main(28)}
                  {next}
                  <button type="button" className={styles.icon} aria-label={t('Повтор записи')} title={t('Повтор записи')}
                    aria-pressed={player.repeat} disabled={aside} onClick={() => player.setRepeat(!player.repeat)}>
                    <Repeat1 size={22} aria-hidden="true" />
                  </button>
                </div>
                <div className={styles.tabs} role="group" aria-label={t('Аудиоплеер')}>
                  <button type="button" aria-pressed={activeTab === 'queue'} onClick={() => setTab('queue')}>
                    {t('Очередь')}{queue.length > 0 && ` · ${queue.length}`}
                  </button>
                  <button type="button" aria-pressed={activeTab === 'pick'} onClick={() => setTab('pick')}>
                    {t('Выбрать суру')}
                  </button>
                </div>
              </section>
            )}

            <div className={styles.scroll}>
              {activeTab === 'queue'
                ? <PlayerQueue playing={status === 'playing'} currentId={currentId} />
                : <PlayerTrackPicker onPlay={() => setTab('queue')} />}
            </div>
          </div>
        </Drawer>
      </ConfigProvider>
    </>
  )
}
