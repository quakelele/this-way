import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, RefObject } from 'react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { skipToken } from '@reduxjs/toolkit/query'
import { useGetRecitationQuery } from 'features/QuranReader/api/quranApi'
import { reciterId, spokenAyahUrl } from 'features/QuranReader/constants/reciters'
import { useTranslation } from 'shared/hooks/useTranslation'
import { loadVoice, VOICE_RATE, voiceOfWords } from '../lib/voice'
import type { Voice } from '../lib/voice'
import { useQuranPlayer } from '../model/playerContext'
import { formatTime, useAudioTime } from '../model/useAudioTime'
import styles from './VoiceWave.module.scss'

interface VoiceWaveProps {
  verseKey: string
  reciter: string
  /** The sound in the player belongs to this ayah. */
  live: boolean
  playing: boolean
  /** Gets `--level`, the loudness of the voice at this moment, from 0 to 1. */
  levelRef: RefObject<HTMLElement | null>
}

const BAR = 3
const GAP = 4
/** How many bars on each side of the voice move with it. */
const REACH = 11

const levelAt = (voice: Voice, seconds: number) => voice[Math.floor(seconds * VOICE_RATE)] ?? 0

/** The ayah as the voice of the reciter. It moves while the ayah sounds, and a press on it moves the sound. */
export const VoiceWave = ({ verseKey, reciter, live, playing, levelRef }: VoiceWaveProps) => {
  const { t } = useTranslation()
  const { audioRef } = useQuranPlayer()
  const { time, duration } = useAudioTime()
  const theme = useSelector((state: RootState) => state.theme.mode)
  const canvas = useRef<HTMLCanvasElement>(null)
  // The heights on the screen: they flow from one ayah to the next.
  const shown = useRef<number[]>([])
  const level = useRef(0)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [draft, setDraft] = useState<number | null>(null)
  const recording = reciterId(reciter)
  const { currentData } = useGetRecitationQuery(recording
    ? { chapterId: Number(verseKey.split(':')[0]), reciterId: recording } : skipToken)
  const ayah = recording ? currentData?.[verseKey] : undefined
  const url = spokenAyahUrl(reciter, verseKey) ?? ayah?.url
  const [heard, setHeard] = useState<{ url: string; voice: Voice } | null>(null)

  useEffect(() => {
    if (!url) return
    let active = true
    loadVoice(url).then(voice => { if (active) setHeard({ url, voice }) }, () => { /* The words are shown instead. */ })
    return () => { active = false }
  }, [url])

  const voice = useMemo(() => heard && heard.url === url ? heard.voice : voiceOfWords(ayah?.words ?? []), [heard, url, ayah])
  const count = Math.max(1, Math.floor((size.width + GAP) / (BAR + GAP)))
  const heights = useMemo(() => {
    const bars = Array.from({ length: count }, (_, bar) => {
      const from = Math.floor(bar / count * voice.length)
      const part = voice.subarray(from, Math.max(from + 1, Math.floor((bar + 1) / count * voice.length)))
      return part.reduce((sum, value) => sum + value, 0) / part.length
    })
    const highest = Math.max(...bars) || 1
    return bars.map(value => 0.07 + 0.75 * (value / highest) ** 1.35)
  }, [count, voice])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context || !size.width) return
    const ratio = window.devicePixelRatio || 1
    element.width = size.width * ratio
    element.height = size.height * ratio
    context.scale(ratio, ratio)
    const color = getComputedStyle(element).color
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const levelElement = levelRef.current
    const step = size.width / count
    if (shown.current.length !== count) shown.current = heights.map(() => 0.04)
    let frame = 0

    const draw = (now: number) => {
      const audio = audioRef.current
      const place = draft ?? (live && audio && audio.duration ? audio.currentTime / audio.duration : 0)
      const target = playing && live && audio && !calm ? levelAt(voice, audio.currentTime) : 0
      // Rises at once with the voice and falls slowly after it.
      level.current += (target - level.current) * (target > level.current ? 0.35 : 0.09)
      levelElement?.style.setProperty('--level', level.current.toFixed(3))

      let settled = level.current < 0.004
      const head = place * count
      context.clearRect(0, 0, size.width, size.height)
      context.fillStyle = color
      for (let bar = 0; bar < count; bar++) {
        const rest = heights[bar] - shown.current[bar]
        shown.current[bar] += calm ? rest : rest * 0.14
        if (Math.abs(rest) > 0.003 && !calm) settled = false
        const near = Math.exp(-(((bar - head) / REACH) ** 2))
        const ripple = Math.sin(now / 150 - Math.abs(bar - head) * 0.75)
        const swing = level.current * (near * (0.3 + 0.24 * ripple) + 0.05 * Math.sin(now / 210 + bar * 1.7))
        const height = Math.max(BAR, Math.min(1, shown.current[bar] + swing) * size.height)
        const filled = Math.min(1, Math.max(0, head - bar))
        context.globalAlpha = 0.24 + 0.76 * filled
        context.beginPath()
        context.roundRect?.(bar * step + (step - BAR) / 2, (size.height - height) / 2, BAR, height, BAR / 2)
        if (!context.roundRect) context.rect(bar * step + (step - BAR) / 2, (size.height - height) / 2, BAR, height)
        context.fill()
      }
      if ((playing && live) || !settled) frame = requestAnimationFrame(draw)
      else levelElement?.style.setProperty('--level', '0')
    }
    frame = requestAnimationFrame(draw)
    const redraw = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    // While the sound stands still, nothing is drawn until its place changes.
    const audio = audioRef.current
    const events = ['seeked', 'durationchange', 'emptied']
    events.forEach(name => audio?.addEventListener(name, redraw))
    return () => {
      cancelAnimationFrame(frame)
      events.forEach(name => audio?.removeEventListener(name, redraw))
    }
  }, [audioRef, count, draft, heights, levelRef, live, playing, size, theme, voice])

  const seek = (seconds: number) => {
    if (live && duration && audioRef.current) audioRef.current.currentTime = Math.min(duration - 0.05, Math.max(0, seconds))
  }
  const placeOf = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    return Math.min(1, Math.max(0, (event.clientX - left) / width))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowRight: time + 5, ArrowUp: time + 5, ArrowLeft: time - 5, ArrowDown: time - 5, Home: 0, End: duration }[event.key]
    if (next === undefined) return
    event.preventDefault()
    seek(next)
  }
  const ready = live && duration > 0

  return (
    <>
      <div className={styles.wave} role="slider" tabIndex={0} aria-label={t('Позиция воспроизведения')} aria-disabled={!ready}
        aria-valuemin={0} aria-valuemax={Math.round(duration)} aria-valuenow={live ? Math.round(time) : 0}
        aria-valuetext={`${formatTime(live ? time : 0)} / ${formatTime(duration)}`}
        onKeyDown={onKeyDown}
        onPointerDown={event => {
          if (event.button !== 0 || !ready) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDraft(placeOf(event))
        }}
        onPointerMove={event => { if (draft !== null) setDraft(placeOf(event)) }}
        onPointerUp={event => {
          if (draft === null) return
          seek(placeOf(event) * duration)
          setDraft(null)
        }}
        onPointerCancel={() => setDraft(null)}>
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <div className={styles.times} aria-hidden="true" data-idle-hide>
        <span>{ready && formatTime(draft === null ? time : draft * duration)}</span>
        <span>{ready && formatTime(duration)}</span>
      </div>
    </>
  )
}
