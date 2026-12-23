export interface Ayah {
  id: number
  number: number
  verse_key: string
  arabicText: string
  translation: string
  transliteration: string
  surahNumber: number
  surahName: string
  text_uthmani: string
  audioUrl: string
  translations: [
    {
      id: number
      resource_id: number
      text: string
    }
  ]
}

export interface QuranResponse {
  ayahs: Ayah[]
  totalPages: number
  currentPage: number
  hasMore: boolean
}

export type Verses = {
  hizb_number: number
  id: number
  juz_number: number
  manzil_number: number
  page_number: number
  rub_el_hizb_number: number
  ruku_number: number
  text_uthmani: string
  translations: Translations[]
  text_uthmani_tajweed?: string
  verse_key: string
  verse_number: number
  words: VerseWord[]
}
export type VerseWord = {
  id: number
  position: number
  audio_url: string | null
  /** Page of the mushaf the word is printed on. */
  page_number: number
  char_type_name: string
  text_uthmani: string
  /** The word as a glyph of the font of its mushaf page. Only a single ayah is asked for with it. */
  code_v2?: string
}
export type Translations = {
  id: number
  resource_id: number
  text: string
}

export type GetAyaResponse = {
  verses: Verses[]
  pagination: Pagination
}

export type Pagination = {
  per_page: number
  current_page: number
  next_page: number
  total_pages: number
  total_records: number
}

export interface GetAyaArg {
  chapter_id: number

}

export type TransliterationResponse = {
  data: { ayahs: { numberInSurah: number; text: string }[] }
}

export type RecitationResponse = {
  audio_files: {
    verse_key: string
    url: string
    /** [index, position, start, end], the times are in milliseconds. */
    segments?: [number, number, number, number][]
  }[]
}

export type Recitation = Record<string, {
  url: string
  words: { position: number; start: number; end: number }[]
}>
