import { useEffect, useRef, useState } from 'react'
import { ConfigProvider, Select } from 'antd'
import { BookOpen, Check, ListPlus, Maximize, Minimize, Repeat, Repeat1, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import type { RootState } from 'app/store/store'
import { trackId } from 'features/QuranPlayer/model/playerContext'
import { useListening } from 'features/QuranPlayer/model/useListening'
import { AyahTrack } from 'features/QuranPlayer/ui/AyahTrack'
import { MainIcon, NextIcon, PreviousIcon } from 'features/QuranPlayer/ui/PlayerIcons'
import { PlayerVolume } from 'features/QuranPlayer/ui/PlayerVolume'
import { VoiceWave } from 'features/QuranPlayer/ui/VoiceWave'
import { reciters } from 'features/QuranReader/constants/reciters'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { ayahCount } from 'features/QuranReader/lib/ayahNumber'
import { ayahPath } from 'features/QuranReader/lib/readingPosition'
import { useGetSurahListByLanguageQuery } from 'features/SurahList/api/surahListApi'
import { ayahsLabel, surahMeta } from 'features/SurahList/lib/surahMeta'
import { SurahPanel } from 'features/SurahList/ui/SurahPanel/SurahPanel'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useFullscreen } from 'shared/hooks/useFullscreen'
import { useIdle } from 'shared/hooks/useIdle'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ListenAyah } from './ListenAyah'
import styles from './ListenDesk.module.scss'

const SPEEDS = [0.75, 1, 1.25, 1.5]
const IDLE_AFTER = 3000

/** The listening page of computers and tablets: the surahs, the player and the queue side by side. */
export const ListenDesk = () => {
  const { t } = useTranslation()
  const {
    player, reciter, live, status, playing, chapterId, verse, verseKey, count, started, toggle, onReciterChange,
  } = useListening()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const localLanguage = useSelector((state: RootState) => state.language.lang.localLanguage)
  const { currentData } = useGetSurahListByLanguageQuery({ localLanguage })
  // A tablet has no room for the third column, so the queue takes the place of the surahs.
  const stage = useRef<HTMLDivElement>(null)
  const [side, setSide] = useState<'surahs' | 'queue'>('surahs')

  const nameOf = (id: number) => t(surahOptions[id - 1].label.russian)
  const surah = currentData?.chapters[chapterId - 1]
  const next = player.queue.flatMap(track => track.kind === 'surah' ? [track] : [])
  const index = live ? player.queue.findIndex(track => trackId(track) === trackId(live)) : -1
  const loading = status === 'loading'
  const repeat = player.repeat ? 'Повтор аята' : player.repeatChapter ? 'Повтор суры' : 'Без повтора'
  const RepeatIcon = player.repeat ? Repeat1 : Repeat
  const onRepeat = () => {
    if (player.repeat) {
      player.setRepeat(false)
      player.setRepeatChapter(true)
    } else if (player.repeatChapter) player.setRepeatChapter(false)
    else player.setRepeat(true)
  }
  // A tapped word uses the same audio element, and its time does not belong to the ayah.
  const sounds = !!live && player.current === live

  // While the reciter reads and nobody moves the mouse, only the ayah and the voice are left.
  // The next ayah takes a moment to load, and that is not a reason to wake up.
  const idle = useIdle((playing || loading) && sounds, IDLE_AFTER)
  const fullscreen = useFullscreen()
  const fullscreenLabel = t(fullscreen.active ? 'Выйти из полного экрана' : 'На весь экран')
  // The header and the tabs of the site are outside this page, and they go away too.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-quiet', idle)
    return () => document.documentElement.removeAttribute('data-quiet')
  }, [idle])

  return (
    <main className={styles.page} data-reading-page data-listen-page>
      <div className={styles.surahs} data-side={side} data-idle-hide>
        <div className={styles.sides} role="group" aria-label={t('Слушать Коран')}>
          <button type="button" aria-pressed={side === 'surahs'} onClick={() => setSide('surahs')}>{t('Суры')}</button>
          <button type="button" aria-pressed={side === 'queue'} onClick={() => setSide('queue')}>
            {t('Очередь')}{next.length > 0 && ` · ${next.length}`}
          </button>
        </div>
        <SurahPanel searchLabel={t('Какую суру включить?')} current={started ? chapterId : undefined}
          onSelect={id => { if (started && id === chapterId) toggle(); else player.playChapterFrom(id) }}
          renderEnd={item => item.verses_count}
          renderAction={item => {
            if (item.id === chapterId && started) return null
            const queued = next.some(track => track.chapterId === item.id)
            const label = `${t(queued ? 'В очереди' : 'В очередь')} · ${nameOf(item.id)}`
            return (
              <button type="button" className={styles.add} aria-label={label} title={t(queued ? 'В очереди' : 'В очередь')}
                disabled={queued} onClick={() => player.add({ kind: 'surah', chapterId: item.id, reciter })}>
                {queued ? <Check size={16} aria-hidden="true" /> : <ListPlus size={16} aria-hidden="true" />}
              </button>
            )
          }} />
      </div>

      <section className={styles.player} aria-label={t('Аудиоплеер')}
        ref={live || !player.current ? player.setMainPlayerElement : undefined}
        data-idle-area data-idle={idle || undefined}>
        <div className={styles.stage} ref={stage} aria-hidden="true"><i /><i /></div>

        <header className={styles.head} data-idle-hide>
          <div className={styles.title}>
            <h1>{chapterId}. {nameOf(chapterId)}</h1>
            {status === 'error'
              ? <p role="alert">{t('Не удалось воспроизвести аудио')}</p>
              : <p>{surah ? surahMeta(surah, t) : ayahsLabel(count, t)}</p>}
          </div>
          <ConfigProvider theme={antdTheme}>
            <div className={styles.reciter}>
              <label htmlFor="listen-reciter">{t('Чтец')}</label>
              <Select id="listen-reciter" variant="borderless" popupMatchSelectWidth={false} placement="bottomRight"
                value={reciter} onChange={onReciterChange}
                options={reciters.map(option => ({ value: option.value, label: t(option.label) }))} />
            </div>
          </ConfigProvider>
          <Link className={styles.read} to={ayahPath(verseKey)}>
            <BookOpen size={17} aria-hidden="true" /> {t('Читать')}
          </Link>
          {fullscreen.toggle && (
            <button type="button" className={styles.fullscreen} onClick={fullscreen.toggle} aria-label={fullscreenLabel} title={fullscreenLabel}>
              {fullscreen.active ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
            </button>
          )}
        </header>

        <ListenAyah chapterId={chapterId} verse={verse} count={count} live={!!live} />

        <VoiceWave verseKey={verseKey} reciter={live?.reciter ?? reciter} live={sounds} playing={playing} levelRef={stage} />
        <div className={styles.controls} data-idle-hide>
          <AyahTrack verse={verse} count={count} live={sounds}
            onPick={picked => player.playChapterFrom(chapterId, picked)} />
          <div className={styles.transport}>
            <button type="button" aria-label={t('Предыдущая запись')} disabled={index <= 0} onClick={() => player.step(-1)}>
              <PreviousIcon size={20} />
            </button>
            <button type="button" className={styles.play} disabled={loading} onClick={toggle} aria-label={t(playing ? 'Пауза' : 'Воспроизвести')}>
              <MainIcon size={26} playing={playing} loading={loading} spin={styles.spin} />
            </button>
            <button type="button" aria-label={t('Следующая запись')} disabled={index < 0 || index >= player.queue.length - 1}
              onClick={() => player.step(1)}>
              <NextIcon size={20} />
            </button>
          </div>
          <div className={styles.modes}>
            <select aria-label={t('Скорость')} value={player.speed} onChange={event => player.setSpeed(Number(event.target.value))}>
              {SPEEDS.map(rate => <option key={rate} value={rate}>{rate}×</option>)}
            </select>
            <button type="button" className={styles.repeat} onClick={onRepeat} disabled={!live}
              aria-label={t(repeat)} title={t(repeat)}
              data-on={player.repeat || player.repeatChapter || undefined}>
              <RepeatIcon size={17} aria-hidden="true" />
            </button>
            <PlayerVolume accent />
          </div>
        </div>
      </section>

      <aside className={styles.queue} data-side={side} data-idle-hide aria-label={t('Очередь')}>
        <div className={styles.queueHead}>
          <h2>{t('Очередь')}</h2>
          {next.length > 0 && <button type="button" onClick={() => next.forEach(player.remove)}>{t('Очистить')}</button>}
        </div>
        <div className={styles.now}>
          <small>{t(playing || loading ? 'Сейчас звучит' : started ? 'Продолжить' : 'Слушать Коран')}</small>
          <strong>{chapterId}. {nameOf(chapterId)}</strong>
        </div>
        {next.length ? (
          <ul>
            {next.map(track => (
              <li key={track.chapterId}>
                <button type="button" onClick={() => player.toggleTrack(track)}>
                  <strong>{track.chapterId}. {nameOf(track.chapterId)}</strong>
                  <small>{ayahsLabel(ayahCount(track.chapterId), t)}</small>
                </button>
                <button type="button" className={styles.remove} onClick={() => player.remove(track)}
                  aria-label={`${t('Удалить из очереди')} · ${nameOf(track.chapterId)}`}>
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{t('Чтобы добавить суру, нажмите рядом с ней')} <ListPlus size={15} aria-hidden="true" /></p>
        )}
      </aside>
    </main>
  )
}
