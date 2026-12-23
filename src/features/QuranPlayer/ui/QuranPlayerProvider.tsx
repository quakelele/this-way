import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLazyGetRecitationQuery } from 'features/QuranReader/api/quranApi'
import { reciterId, reciters, spokenAyahUrl } from 'features/QuranReader/constants/reciters'
import { ayahCount } from 'features/QuranReader/lib/ayahNumber'
import {
  DEFAULT_RECITER, isTransient, QuranPlayerContext, READER_RECITER_KEY, trackId, withReciter,
} from '../model/playerContext'
import type { PlaybackStatus, QuranTrack } from '../model/playerContext'
import {
  closeListeningPosition, readListeningPosition, readWasPlaying, saveListeningPosition, saveWasPlaying,
} from '../lib/listeningPosition'
import { useStoredState } from 'shared/hooks/useStoredState'

/** A surah is played ayah by ayah, so that the text can follow the sound. */
const chapterTracks = (chapterId: number, reciter: string) =>
  Array.from({ length: ayahCount(chapterId) ?? 0 }, (_, index): QuranTrack => (
    { kind: 'ayah', verseKey: `${chapterId}:${index + 1}`, reciter }))

/** What was playing before the page was reloaded. */
const readRestored = () => {
  const position = readListeningPosition()
  if (!position || position.closed) return null
  const { verseKey, reciter, time, next } = position
  const [chapterId, verse] = verseKey.split(':').map(Number)
  const tracks = chapterTracks(chapterId, reciter)
  return {
    time, playing: readWasPlaying(), track: tracks[verse - 1], sequence: { chapterId, reciter },
    queue: [...tracks, ...next.map((id): QuranTrack => ({ kind: 'surah', chapterId: id, reciter }))],
  }
}

export const QuranPlayerProvider = ({ children }: { children: ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement>(null)
  const request = useRef({ version: 0 })
  const [restored] = useState(readRestored)
  const [savedReciter, saveReciter] = useStoredState(READER_RECITER_KEY, DEFAULT_RECITER)
  const [viewReciter, setViewReciter] = useState<string | null>(null)
  const reciter = viewReciter ?? (reciters.some(item => item.value === savedReciter) ? savedReciter : DEFAULT_RECITER)
  const [queue, setQueue] = useState<QuranTrack[]>(restored?.queue ?? [])
  const [current, setCurrent] = useState<QuranTrack | null>(restored?.track ?? null)
  const [interrupted, setInterrupted] = useState<{ track: QuranTrack; repeat: boolean; time: number } | null>(null)
  const [chapterSequence, setChapterSequence] = useState<{ chapterId: number; reciter: string } | null>(restored?.sequence ?? null)
  const [names, setNames] = useState<QuranTrack[]>([])
  const stopNames = useCallback(() => setNames([]), [])
  const [status, setStatus] = useState<PlaybackStatus>(!restored ? 'idle' : restored.playing ? 'loading' : 'paused')
  const [repeat, setRepeat] = useState(false)
  const [repeatChapter, setRepeatChapter] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [savedVolume, setVolume] = useStoredState('quran-player-volume', 1)
  const volume = Number.isFinite(savedVolume) ? Math.min(1, Math.max(0, savedVolume)) : 1
  const [highlightWords, setHighlightWords] = useStoredState('quran-highlight-words', true)
  const [expanded, setExpanded] = useState(false)
  const [mainPlayerElement, setMainPlayerElement] = useState<HTMLElement | null>(null)
  const [mainPlayerInView, setMainPlayerInView] = useState(false)
  const [getRecitation] = useLazyGetRecitationQuery()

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

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !chapterSequence || current?.kind !== 'ayah' || (status !== 'playing' && status !== 'paused')) return
    const next = queue.flatMap(track => track.kind === 'surah' ? track.chapterId : [])
    // Whole seconds: there is no need to write to the storage more often.
    const save = () => saveListeningPosition({
      verseKey: current.verseKey, reciter: current.reciter, time: Math.floor(audio.currentTime), next,
    })
    save()
    audio.addEventListener('timeupdate', save)
    return () => audio.removeEventListener('timeupdate', save)
  }, [chapterSequence, current, status, queue])

  const goesOn = !!chapterSequence && current?.kind === 'ayah' && (status === 'playing' || status === 'loading')
  // The browser has forbidden the sound until the first tap.
  const waitsForTap = useRef(false)
  useEffect(() => saveWasPlaying(goesOn || waitsForTap.current), [goesOn])

  const resetSource = (audio: HTMLAudioElement) => {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }

  const resolveAudio = async (track: Exclude<QuranTrack, { kind: 'surah' }>) => {
    if (track.kind === 'name') return track.url
    if (track.kind === 'word') return new URL(track.url, 'https://audio.qurancdn.com/').href
    if (track.audioUrl) return track.audioUrl
    const chapterId = Number(track.verseKey.split(':')[0])
    const recording = reciterId(track.reciter)
    if (!recording) return spokenAyahUrl(track.reciter, track.verseKey)
    const ayahs = await getRecitation({ chapterId, reciterId: recording }, true).unwrap()
    return ayahs[track.verseKey]?.url
  }

  // After a reload the player goes on from the same second, or waits there if it was on a pause.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || restored?.track.kind !== 'ayah') return
    const pending = request.current
    const version = ++pending.version
    audio.currentTime = restored.time
    resolveAudio(restored.track).then(async url => {
      if (version !== pending.version) return
      if (!url) throw new Error('Missing audio URL')
      // Only the length of the ayah is needed now.
      audio.preload = 'metadata'
      audio.src = url
      audio.currentTime = restored.time
      if (!restored.playing) return
      await audio.play()
      if (version === pending.version) setStatus('playing')
    }).catch((error: unknown) => {
      if (version !== pending.version) return
      waitsForTap.current = error instanceof DOMException && error.name === 'NotAllowedError'
      setStatus('paused')
    })
    const onTap = () => {
      if (!waitsForTap.current) return
      waitsForTap.current = false
      // The tap itself may start or close something in the player, and then that is what counts.
      window.setTimeout(() => {
        if (version === pending.version) void start(restored.track, true)
      })
    }
    window.addEventListener('click', onTap, { capture: true })
    return () => window.removeEventListener('click', onTap, { capture: true })
    // Only once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = async (track: QuranTrack, keepSource = false, loop = false) => {
    const audio = audioRef.current
    if (!audio) return
    if (track.kind === 'surah') {
      playChapter(track.chapterId, track.reciter)
      return
    }
    const from = keepSource ? audio.currentTime : 0
    const pending = request.current
    const version = ++pending.version
    setCurrent(track)
    setRepeat(loop)
    if (!isTransient(track)) {
      setInterrupted(null)
      setNames([])
    }
    setStatus('loading')
    try {
      if (!keepSource || !audio.getAttribute('src')) {
        resetSource(audio)
        const url = await resolveAudio(track)
        if (version !== pending.version) return
        if (!url) throw new Error('Missing audio URL')
        audio.src = url
        audio.currentTime = from
        audio.playbackRate = audio.defaultPlaybackRate
      }
      await audio.play()
      if (version === pending.version) setStatus('playing')
    } catch {
      if (version === pending.version) setStatus('error')
    }
  }

  const playChapter = (chapterId: number, reciter: string, verse = 1) => {
    const tracks = chapterTracks(chapterId, reciter)
    if (!tracks[verse - 1]) return
    setChapterSequence({ chapterId, reciter })
    // The surahs queued by hand wait for their turn.
    setQueue(items => [...tracks, ...items
      .filter(item => item.kind === 'surah' && item.chapterId !== chapterId).map(item => withReciter(item, reciter))])
    void start(tracks[verse - 1])
  }

  const playChapterFrom = (chapterId: number, verse?: number) => playChapter(chapterId, reciter, verse)

  const inPlayer = [current, interrupted?.track].find(track => track?.kind === 'ayah')
  const voice = inPlayer?.kind === 'ayah' ? inPlayer.reciter : reciter
  const sounds = status === 'playing' || status === 'loading'

  const changeVoice = (value: string) => {
    setQueue(items => items.map(item => withReciter(item, value)))
    setChapterSequence(sequence => sequence && { ...sequence, reciter: value })
    setInterrupted(item => item && { ...item, track: withReciter(item.track, value), time: 0 })
    if (current?.kind !== 'ayah' || current.reciter === value) return
    const track = withReciter(current, value)
    if (sounds) {
      void start(track, false, repeat)
      return
    }
    request.current.version++
    if (audioRef.current) resetSource(audioRef.current)
    setCurrent(track)
  }

  const setReciter = (value: string) => {
    if (viewReciter === null) saveReciter(value)
    else setViewReciter(value)
    if (voice !== value) changeVoice(value)
  }

  // Opening or leaving the translation view does not break into a sound. On a pause the next press
  // of the button already plays the new voice.
  const lastReciter = useRef(reciter)
  useEffect(() => {
    if (lastReciter.current === reciter) return
    lastReciter.current = reciter
    if (!sounds && voice !== reciter) changeVoice(reciter)
    // Only when the choice changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciter])

  const add = (track: QuranTrack) => setQueue(items => (
    items.some(item => trackId(item) === trackId(track)) ? items : [...items, track]
  ))

  const toggle = () => {
    if (status === 'loading') return
    if (current && status === 'playing') {
      audioRef.current?.pause()
      setStatus('paused')
    } else if (current) {
      void start(current, status === 'paused', repeat)
    } else if (queue[0]) {
      void start(queue[0])
    }
  }

  const interrupt = () => {
    if (current && !isTransient(current)) setInterrupted({ track: current, repeat, time: audioRef.current?.currentTime ?? 0 })
  }

  const toggleTrack = (track: QuranTrack, loop?: boolean) => {
    if (current && trackId(current) === trackId(track)) {
      if (loop === undefined) toggle()
      else if (status === 'playing' || status === 'loading') setRepeat(loop)
      else void start(current, status === 'paused', loop)
      return
    }
    if (isTransient(track)) {
      setNames([])
      // The queue and the place in it stay as they are, to come back to after the word.
      interrupt()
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

  const playNames = (tracks: QuranTrack[]) => {
    if (!tracks.length) return
    interrupt()
    setNames(tracks)
    void start(tracks[0])
  }

  const stop = () => {
    request.current.version++
    setNames([])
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
    closeListeningPosition()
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
    const nextName = names[names.findIndex(track => current && trackId(track) === trackId(current)) + 1]
    if (current?.kind === 'name' && nextName) {
      void start(nextName)
      return
    }
    setNames([])
    const next = currentIndex >= 0 ? queue[currentIndex + 1] : undefined
    if (repeatChapter && chapterSequence && current?.kind === 'ayah' && next?.kind !== 'ayah') {
      playChapter(chapterSequence.chapterId, chapterSequence.reciter)
    } else if (next) void start(next)
    else if (current && isTransient(current)) {
      if (!interrupted) {
        stop()
        return
      }
      if (audioRef.current) {
        resetSource(audioRef.current)
        audioRef.current.currentTime = interrupted.time
      }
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
      reciter, voice, setReciter, setViewReciter, audioRef, queue, current, interrupted, chapterSequence, playingNames: names.length > 0, status, repeat, repeatChapter, speed, volume, highlightWords, expanded,
      mainPlayerInView, setMainPlayerElement,
      setExpanded, setRepeat, setRepeatChapter, setSpeed, setVolume, setHighlightWords,
      add, remove, clear, toggle, toggleTrack, playQueue, playChapterFrom, playNames, stopNames, step,
    }}>
      {children}
      <audio ref={audioRef} preload="none" loop={repeat && !!current && !isTransient(current)} onEnded={onEnded}
        onError={() => {
          // Nobody asked for the sound yet when the player has only come back after a reload.
          if (audioRef.current?.getAttribute('src')) setStatus(value => value === 'paused' ? value : 'error')
        }} />
    </QuranPlayerContext.Provider>
  )
}
