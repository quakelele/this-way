import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  useLazyGetAudioQuery, useLazyGetChapterAudioQuery, useLazyGetChapterAyahAudioQuery,
} from 'features/QuranReader/api/quranApi'
import { reciters } from 'features/QuranReader/constants/reciters'
import { isTransient, QuranPlayerContext, trackId } from '../model/playerContext'
import type { PlaybackStatus, QuranTrack } from '../model/playerContext'
import { useStoredState } from 'shared/hooks/useStoredState'

export const QuranPlayerProvider = ({ children }: { children: ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement>(null)
  const request = useRef({ version: 0 })
  const [queue, setQueue] = useState<QuranTrack[]>([])
  const [current, setCurrent] = useState<QuranTrack | null>(null)
  const [interrupted, setInterrupted] = useState<{ track: QuranTrack; repeat: boolean } | null>(null)
  const [chapterSequence, setChapterSequence] = useState<{ chapterId: number; reciter: string } | null>(null)
  const [status, setStatus] = useState<PlaybackStatus>('idle')
  const [repeat, setRepeat] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [savedVolume, setVolume] = useStoredState('quran-player-volume', 1)
  const volume = Number.isFinite(savedVolume) ? Math.min(1, Math.max(0, savedVolume)) : 1
  const [expanded, setExpanded] = useState(false)
  const [mainPlayerElement, setMainPlayerElement] = useState<HTMLElement | null>(null)
  const [mainPlayerInView, setMainPlayerInView] = useState(false)
  const [getAyahAudio] = useLazyGetAudioQuery()
  const [getChapterAudio] = useLazyGetChapterAudioQuery()
  const [getChapterAyahAudio] = useLazyGetChapterAyahAudioQuery()

  useLayoutEffect(() => {
    if (!mainPlayerElement) {
      setMainPlayerInView(false)
      return
    }
    const header = document.querySelector('header')
    const headerHeight = header?.getBoundingClientRect().height ?? 0
    const bounds = mainPlayerElement.getBoundingClientRect()
    setMainPlayerInView(bounds.bottom > headerHeight && bounds.top < window.innerHeight)
    const observer = new IntersectionObserver(([entry]) => {
      setMainPlayerInView(entry.isIntersecting && entry.intersectionRatio > 0)
    }, { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: [0, 0.001] })
    observer.observe(mainPlayerElement)
    return () => observer.disconnect()
  }, [mainPlayerElement])

  useEffect(() => {
    const audio = audioRef.current
    if (audio) {
      audio.defaultPlaybackRate = speed
      audio.playbackRate = speed
    }
  }, [speed])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  useEffect(() => {
    const pending = request.current
    return () => { pending.version++ }
  }, [])

  const resetSource = (audio: HTMLAudioElement) => {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }

  const resolveAudio = async (track: QuranTrack) => {
    if (track.kind === 'name') return track.url
    if (track.kind === 'word') return new URL(track.url, 'https://audio.qurancdn.com/').href
    if (track.kind === 'ayah') {
      if (track.audioUrl) return track.audioUrl
      const response = await getAyahAudio({ surahKeys: track.verseKey, reciter: track.reciter }, true).unwrap()
      return response.data?.audioSecondary?.[0] || response.data?.audio
    }
    const reciter = reciters.find(item => item.value === track.reciter) ?? reciters[0]
    const response = await getChapterAudio({ chapterId: track.chapterId, reciterId: reciter.chapterReciterId }, true).unwrap()
    return response.audio_file?.audio_url
  }

  const start = async (track: QuranTrack, keepSource = false, loop = false) => {
    const audio = audioRef.current
    if (!audio) return
    const pending = request.current
    const version = ++pending.version
    setCurrent(track)
    setRepeat(loop)
    if (!isTransient(track)) setInterrupted(null)
    setStatus('loading')
    try {
      if (!keepSource || !audio.getAttribute('src')) {
        resetSource(audio)
        const url = await resolveAudio(track)
        if (version !== pending.version) return
        if (!url) throw new Error('Missing audio URL')
        audio.src = url
        audio.playbackRate = audio.defaultPlaybackRate
      }
      await audio.play()
      if (version === pending.version) setStatus('playing')
    } catch {
      if (version === pending.version) setStatus('error')
    }
  }

  const playChapterFrom = async (chapterId: number, reciter: string, verse = 1) => {
    const audio = audioRef.current
    if (!audio) return
    const pending = request.current
    const version = ++pending.version
    const firstTrack = { kind: 'ayah', verseKey: `${chapterId}:${verse}`, reciter } as const
    resetSource(audio)
    setCurrent(firstTrack)
    setChapterSequence({ chapterId, reciter })
    setQueue([])
    setRepeat(false)
    setStatus('loading')
    try {
      const { data } = await getChapterAyahAudio({ chapterId, reciter }, true).unwrap()
      if (version !== pending.version) return
      const ayahs = [...data.ayahs].sort((a, b) => a.numberInSurah - b.numberInSurah)
      if (data.number !== chapterId || ayahs.length !== data.numberOfAyahs ||
          ayahs.some((ayah, index) => ayah.numberInSurah !== index + 1)) {
        throw new Error('Incomplete chapter audio')
      }
      const tracks = ayahs.slice(verse - 1).map((ayah): QuranTrack => ({
        kind: 'ayah',
        verseKey: `${chapterId}:${ayah.numberInSurah}`,
        reciter,
        audioUrl: ayah.audioSecondary?.[0] || ayah.audio,
      }))
      if (!tracks.length) throw new Error('Ayah outside chapter')
      setQueue(tracks)
      void start(tracks[0])
    } catch {
      if (version === pending.version) setStatus('error')
    }
  }

  const add = (track: QuranTrack) => setQueue(items => (
    items.some(item => trackId(item) === trackId(track)) ? items : [...items, track]
  ))

  const toggle = () => {
    if (status === 'loading') return
    if (current && status === 'playing') {
      audioRef.current?.pause()
      setStatus('paused')
    } else if (current) {
      if (status === 'error' && chapterSequence && current.kind === 'ayah' && !queue.length) {
        void playChapterFrom(chapterSequence.chapterId, chapterSequence.reciter, Number(current.verseKey.split(':')[1]))
      } else {
        void start(current, status === 'paused', repeat)
      }
    } else if (queue[0]) {
      void start(queue[0])
    }
  }

  const toggleTrack = (track: QuranTrack, loop?: boolean) => {
    if (current && trackId(current) === trackId(track)) {
      if (loop === undefined) toggle()
      else if (status === 'playing' || status === 'loading') setRepeat(loop)
      else void start(current, status === 'paused', loop)
      return
    }
    if (isTransient(track)) {
      // The queue and the place in it stay as they are, to come back to after the word.
      if (current && !isTransient(current)) setInterrupted({ track: current, repeat })
      void start(track, false, loop)
      return
    }
    if (track.kind !== 'ayah' || !chapterSequence || track.reciter !== chapterSequence.reciter ||
        !track.verseKey.startsWith(`${chapterSequence.chapterId}:`)) {
      setChapterSequence(null)
    }
    add(track)
    void start(track, false, loop)
  }

  const stop = () => {
    request.current.version++
    if (audioRef.current) resetSource(audioRef.current)
    setCurrent(null)
    setInterrupted(null)
    setChapterSequence(null)
    setRepeat(false)
    setStatus('idle')
  }

  const remove = (track: QuranTrack) => {
    const key = trackId(track)
    if (current && trackId(current) === key) stop()
    setQueue(items => items.filter(item => trackId(item) !== key))
  }

  const clear = () => {
    stop()
    setQueue([])
    setExpanded(false)
  }

  const playQueue = (tracks: QuranTrack[], loop = false) => {
    if (!tracks.length) return
    setQueue(tracks)
    setChapterSequence(null)
    void start(tracks[0], false, loop)
  }

  const currentIndex = current ? queue.findIndex(track => trackId(track) === trackId(current)) : -1
  const step = (direction: -1 | 1) => {
    const track = queue[currentIndex + direction]
    if (track) void start(track)
  }

  const onEnded = () => {
    const next = currentIndex >= 0 ? queue[currentIndex + 1] : undefined
    if (next) void start(next)
    else if (current && isTransient(current)) {
      if (!interrupted) {
        stop()
        return
      }
      if (audioRef.current) resetSource(audioRef.current)
      setCurrent(interrupted.track)
      setRepeat(interrupted.repeat)
      setInterrupted(null)
      setStatus('paused')
    }
    else {
      if (audioRef.current) audioRef.current.currentTime = 0
      setStatus('paused')
    }
  }

  return (
    <QuranPlayerContext.Provider value={{
      audioRef, queue, current, interrupted, chapterSequence, status, repeat, speed, volume, expanded,
      mainPlayerInView, setMainPlayerElement,
      setExpanded, setRepeat, setSpeed, setVolume,
      add, remove, clear, toggle, toggleTrack, playQueue, playChapterFrom, step,
    }}>
      {children}
      <audio ref={audioRef} preload="none" loop={repeat && !!current && !isTransient(current)} onEnded={onEnded}
        onError={() => {
          if (audioRef.current?.getAttribute('src')) setStatus('error')
        }} />
    </QuranPlayerContext.Provider>
  )
}
