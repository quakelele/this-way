import { createContext, useContext } from 'react'
import type { RefObject } from 'react'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { reciters } from 'features/QuranReader/constants/reciters'

export type QuranTrack =
  | { kind: 'surah'; chapterId: number; reciter: string }
  | { kind: 'ayah'; verseKey: string; reciter: string; audioUrl?: string }
  | { kind: 'word'; wordId: number; text: string; url: string }

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

export const DEFAULT_RECITER = reciters[0].value
export const READER_RECITER_KEY = 'quran-reciter'

export function readReaderReciter() {
  try {
    const value = JSON.parse(localStorage.getItem(READER_RECITER_KEY) ?? 'null')
    return reciters.find(reciter => reciter.value === value)?.value ?? DEFAULT_RECITER
  } catch {
    return DEFAULT_RECITER
  }
}

export function trackId(track: QuranTrack) {
  if (track.kind === 'surah') return `surah:${track.chapterId}:${track.reciter}`
  if (track.kind === 'ayah') return `ayah:${track.verseKey}:${track.reciter}`
  return `word:${track.wordId}`
}

export function trackTitle(track: QuranTrack, t: (key: string) => string) {
  if (track.kind === 'word') return track.text
  const chapter = track.kind === 'surah' ? track.chapterId : Number(track.verseKey.split(':')[0])
  const label = surahOptions[chapter - 1]?.label.russian
  const title = label ? t(label) : String(chapter)
  return track.kind === 'ayah' ? `${title} · ${track.verseKey}` : title
}

interface QuranPlayer {
  audioRef: RefObject<HTMLAudioElement | null>
  queue: QuranTrack[]
  current: QuranTrack | null
  chapterSequence: { chapterId: number; reciter: string } | null
  status: PlaybackStatus
  repeat: boolean
  speed: number
  volume: number
  expanded: boolean
  mainPlayerInView: boolean
  setMainPlayerElement: (element: HTMLElement | null) => void
  setExpanded: (open: boolean) => void
  setRepeat: (repeat: boolean) => void
  setSpeed: (speed: number) => void
  setVolume: (volume: number) => void
  add: (track: QuranTrack) => void
  remove: (track: QuranTrack) => void
  clear: () => void
  toggleTrack: (track: QuranTrack, loop?: boolean) => void
  playChapterFrom: (chapterId: number, reciter: string, verse?: number) => void
  playQueue: (tracks: QuranTrack[], repeat?: boolean) => void
  toggle: () => void
  step: (direction: -1 | 1) => void
}

export const QuranPlayerContext = createContext<QuranPlayer | null>(null)

export function useQuranPlayer() {
  const player = useContext(QuranPlayerContext)
  if (!player) throw new Error('QuranPlayerProvider is required')
  return player
}
