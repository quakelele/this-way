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

export function withReciter(track: QuranTrack, reciter: string): QuranTrack {
  if (track.kind === 'surah') return { ...track, reciter }
  if (track.kind === 'ayah') return { kind: 'ayah', verseKey: track.verseKey, reciter }
  return track
}

export function trackTitle(track: QuranTrack, t: (key: string) => string) {
  if (track.kind === 'word' || track.kind === 'name') return track.text
  const chapter = track.kind === 'surah' ? track.chapterId : Number(track.verseKey.split(':')[0])
  const label = surahOptions[chapter - 1]?.label.russian
  const title = label ? t(label) : String(chapter)
  return track.kind === 'ayah' ? `${title} · ${track.verseKey}` : title
}

interface QuranPlayer {
  /** Who reads what is started next: one choice for the whole site. */
  reciter: string
  /** Who reads what is in the player now. It can be another one while a sound started elsewhere goes on. */
  voice: string
  /** The translation view has a choice of its own while it is open. */
  setViewReciter: (reciter: string | null) => void
  /** What is in the player goes on with the new voice. */
  setReciter: (reciter: string) => void
  audioRef: RefObject<HTMLAudioElement | null>
  queue: QuranTrack[]
  current: QuranTrack | null
  /** What was playing before a word or a name was tapped. */
  interrupted: { track: QuranTrack; repeat: boolean } | null
  chapterSequence: { chapterId: number; reciter: string } | null
  /** The names of Allah are being played one after another. */
  playingNames: boolean
  status: PlaybackStatus
  repeat: boolean
  /** The surah starts again when it ends. */
  repeatChapter: boolean
  speed: number
  volume: number
  /** Light up each word while the reciter says it. */
  highlightWords: boolean
  expanded: boolean
  mainPlayerInView: boolean
  setMainPlayerElement: (element: HTMLElement | null) => void
  setExpanded: (open: boolean) => void
  setRepeat: (repeat: boolean) => void
  setRepeatChapter: (repeat: boolean) => void
  setSpeed: (speed: number) => void
  setVolume: (volume: number) => void
  setHighlightWords: (highlight: boolean) => void
  add: (track: QuranTrack) => void
  remove: (track: QuranTrack) => void
  clear: () => void
  toggleTrack: (track: QuranTrack, loop?: boolean) => void
  playChapterFrom: (chapterId: number, verse?: number) => void
  playQueue: (tracks: QuranTrack[], repeat?: boolean) => void
  playNames: (names: QuranTrack[]) => void
  /** The name that sounds now is the last one. */
  stopNames: () => void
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

/** The surah in the player, however it was started, even while a single word is being played over it. */
export function useSurahInPlayer() {
  const { current, interrupted, chapterSequence, status } = useQuranPlayer()
  const track = [current, interrupted?.track].find(item =>
    item?.kind === 'surah' || (item?.kind === 'ayah' && chapterSequence !== null))
  if (track?.kind !== 'surah' && track?.kind !== 'ayah') return undefined
  const [chapterId, verse] = track.kind === 'ayah' ? track.verseKey.split(':').map(Number) : [track.chapterId]
  return { track, chapterId, verse, status: track === current ? status : 'paused' as const }
}

export function useQuranPlayer() {
  const player = useContext(QuranPlayerContext)
  if (!player) throw new Error('QuranPlayerProvider is required')
  return player
}
