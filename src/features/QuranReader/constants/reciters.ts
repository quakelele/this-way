import { ayahNumber } from '../lib/ayahNumber'

interface Reciter {
  value: string
  label: string
  /** Number of the recording at quran.com, which also has the time of every word. */
  chapterReciterId?: number
  /** A translation read aloud: the language of the site it goes with, and where the sound of an ayah is. */
  spoken?: { language: string; urlOf: (verseKey: string) => string }
}

export const reciters: Reciter[] = [
    { value: 'ar.alafasy', label: 'Аль-Афаси', chapterReciterId: 7 },
    { value: 'ar.shaatree', label: 'Аш-Шатри', chapterReciterId: 4 },
    { value: 'ar.husary', label: 'Аль-Хусари', chapterReciterId: 6 },
    { value: 'ar.husarymuallim', label: 'Аль-Хусари, учебное чтение', chapterReciterId: 12 },
    { value: 'ar.abdulbasitmurattal', label: 'Абдуль-Басит, обычное чтение', chapterReciterId: 2 },
    { value: 'ar.abdulbasitmujawwad', label: 'Абдуль-Басит, протяжное чтение', chapterReciterId: 1 },
    {
      value: 'ru.kuliev', label: 'Русский перевод, Кулиев',
      spoken: { language: 'ru', urlOf: verseKey => `https://cdn.islamic.network/quran/audio/128/ru.kuliev-audio/${ayahNumber(verseKey)}.mp3` },
    },
  ]

const find = (value: string) => reciters.find(reciter => reciter.value === value) ?? reciters[0]

/** Undefined for a translation read aloud: there is no time of the words for it. */
export const reciterId = (value: string) => find(value).chapterReciterId

/** The sound of an ayah of a translation, undefined for a reciter of the Quran itself. */
export const spokenAyahUrl = (value: string, verseKey: string) => find(value).spoken?.urlOf(verseKey)

/** The translation read aloud in the language of the site. */
export const spokenTranslation = (language: string) => reciters.find(reciter => reciter.spoken?.language === language)?.value ?? null
