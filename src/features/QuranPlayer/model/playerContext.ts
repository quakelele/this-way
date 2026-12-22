import { createContext, useContext } from 'react'
import type { RefObject } from 'react'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { reciters } from 'features/QuranReader/constants/reciters'

export type QuranTrack =
  | { kind: 'surah'; chapterId: number; reciter: string }
  | { kind: 'ayah'; verseKey: string; reciter: string; audioUrl?: string }
  | { kind: 'word'; wordId: number; text: string; url: string }
  | { kind: 'name'; number: number; text: string; url: string }

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

/** Words and names are short sounds that never enter the queue. */
export const isTransient = (track: QuranTrack) => track.kind === 'word' || track.kind === 'name'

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
  if (track.kind === 'name') return `name:${track.number}`
  return `word:${track.wordId}`
}

export function trackTitle(track: QuranTrack, t: (key: string) => string) {
  if (track.kind === 'word' || track.kind === 'name') return track.text
  const chapter = track.kind === 'surah' ? track.chapterId : Number(track.verseKey.split(':')[0])
  const label = surahOptions[chapter - 1]?.label.russian
  const title = label ? t(label) : String(chapter)
  return track.kind === 'ayah' ? `${title} · ${track.verseKey}` : title
}

interface QuranPlayer {
  audioRef: RefObject<HTMLAudioElement | null>
  queue: QuranTrack[]
  current: QuranTrack | null
  /** What was playing before a word or a name was tapped. */
  interrupted: { track: QuranTrack; repeat: boolean } | null
  chapterSequence: { chapterId: number; reciter: string } | null
  status: PlaybackStatus
  repeat: boolean
  speed: number
  volume: number
  /** Light up each word while the reciter says it. */
  highlightWords: boolean
  expanded: boolean
  mainPlayerInView: boolean
  setMainPlayerElement: (element: HTMLElement | null) => void
  setExpanded: (open: boolean) => void
  setRepeat: (repeat: boolean) => void
  setSpeed: (speed: number) => void
  setVolume: (volume: number) => void
  setHighlightWords: (highlight: boolean) => void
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

/** The word being played, and a way to play another one: used by the ayah cards and the mushaf. */
export function useWordAudio() {
  const player = useQuranPlayer()
  return {
    playingWord: player.current?.kind === 'word' && player.status === 'playing' ? player.current.wordId : null,
    playWord: (word: { id: number; text_uthmani: string; audio_url: string | null }) => {
      if (word.audio_url) {
        player.toggleTrack({ kind: 'word', wordId: word.id, text: word.text_uthmani, url: word.audio_url })
      }
    },
  }
}

export function useQuranPlayer() {
  const player = useContext(QuranPlayerContext)
  if (!player) throw new Error('QuranPlayerProvider is required')
  return player
}
