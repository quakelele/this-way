import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { withWordAudio } from 'shared/lib/wordAudio'
import type {
  GetAyaResponse,
  Recitation,
  RecitationResponse,
  TransliterationResponse,
  Verses,
} from '../model/types'
import { QURAN_TRANSLATION_BASE_URL } from '../constants/urls'

export const AYAH_PAGE_SIZE = 12
const WORD_FIELDS = 'text_uthmani,audio_url'

export const quranApi = createApi({
  tagTypes: ['ay'],
  reducerPath: 'quranApi',
  baseQuery: fetchBaseQuery({ baseUrl: QURAN_TRANSLATION_BASE_URL, timeout: 15000 }),
  endpoints: build => ({
    /** Sound of every ayah of a surah, with the time each word is said at. */
    getRecitation: build.query<Recitation, { chapterId: number; reciterId: number }>({
      query: ({ chapterId, reciterId }) => ({
        url: `recitations/${reciterId}/by_chapter/${chapterId}`,
        params: { fields: 'segments,url', per_page: 300 },
      }),
      transformResponse: ({ audio_files }: RecitationResponse) => Object.fromEntries(audio_files.map(file => [
        file.verse_key,
        {
          // The mirror the API names for one of the reciters often hangs; this is its original.
          url: new URL(
            file.url.replace('//mirrors.quranicaudio.com/everyayah/', 'https://everyayah.com/data/'),
            'https://verses.quran.com/',
          ).href,
          words: (file.segments ?? []).map(([, position, start, end]) => ({ position, start, end })),
        },
      ])),
    }),
    getVerse: build.query<{ verse: Verses }, { verseKey: string; translation: number }>({
      query: ({ verseKey, translation }) => ({
        url: `verses/by_key/${verseKey}`,
        params: { translations: translation, fields: 'text_uthmani', words: true, word_fields: WORD_FIELDS },
      }),
      transformResponse: ({ verse }: { verse: Verses }) => ({ verse: withWordAudio(verse) }),
    }),
    getChapterAudio: build.query<{ audio_file: { audio_url: string } }, { chapterId: number; reciterId: number }>({
      query: ({ chapterId, reciterId }) => `chapter_recitations/${reciterId}/${chapterId}`,
    }),
    
    getAya: build.infiniteQuery<
      GetAyaResponse,
      {
        id: string
        startPage: number
        language: { isTajweedEnabled: boolean, localLanguage: string; translationLanguage: number }
      },
      number
    >({
      query: ({ queryArg: obj, pageParam }) => {
        const { id, language } = obj
       
        return {
          url: `verses/by_chapter/${id}`,
          params: {
            translations: language.translationLanguage,
            language: language.localLanguage,
            fields: language.isTajweedEnabled ? 'text_uthmani,text_uthmani_tajweed' : 'text_uthmani',
            words: true,
            word_fields: WORD_FIELDS,
            per_page: AYAH_PAGE_SIZE,
            page: pageParam,
          },
        }
      },
      transformResponse: (data: GetAyaResponse) => ({ ...data, verses: data.verses.map(withWordAudio) }),
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: lastPage => {
          const currentPage = lastPage.pagination.current_page
          const totalPages = lastPage.pagination.total_pages
          return currentPage < totalPages ? currentPage + 1 : undefined
        },
        getPreviousPageParam: (_firstPage, _allPages, firstPageParam) => {
          return firstPageParam > 1 ? firstPageParam - 1 : undefined
        },
      },
      providesTags: [{ type: 'ay', id: 'LIST' }],
    }),
    /** Every ayah of a surah by its number. */
    getTransliteration: build.query<Record<number, string>, number>({
      query: chapterId => `https://api.alquran.cloud/v1/surah/${chapterId}/en.transliteration`,
      transformResponse: ({ data }: TransliterationResponse) =>
        Object.fromEntries(data.ayahs.map(ayah => [ayah.numberInSurah, ayah.text])),
    }),
  }),
})

export const {
  useGetRecitationQuery,
  useLazyGetRecitationQuery,
  useGetVerseQuery,
  useLazyGetVerseQuery,
  useLazyGetChapterAudioQuery,
  useGetAyaInfiniteQuery,
  useGetTransliterationQuery,
} = quranApi

// import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
// import { QuranResponse, Ayah } from '../model/types';

// export const quranApi = createApi({
//   reducerPath: 'quranApi',
//   baseQuery: fetchBaseQuery({ baseUrl: 'https://api.quran.com/api/v4/' }),
//   endpoints: (builder) => ({
//     getAyahs: builder.query<QuranResponse, { chapterId: number; page: number }>({
//       query: ({ chapterId, page }) =>
//         `verses/by_chapter/${chapterId}?translations=45&language=ru&fields=text_uthmani,translations&per_page=4&page=${page}`,
//     }),
//     getSurahName: builder.query<{ name: string }, number>({
//       query: (chapterId) => `chapters/${chapterId}?language=ru`,
//     }),
//     getTransliteration: builder.query<{ text: string }, string>({
//       query: (verseKey) => ({
//         url: `https://api.alquran.cloud/v1/ayah/${verseKey}/en.transliteration`,
//         baseUrl: '',
//       }),
//     }),
//     getAudio: builder.query<{ audio: any }, any>({
//       query: (verseKey) => ({
//         url: `https://api.alquran.cloud/v1/ayah/${verseKey}/ar.alafasy`,
//         baseUrl: '',
//       }),
//     }),
//     getAyahById: builder.query<Ayah, string>({
//       query: (verseKey) =>
//         `verses/by_key/${verseKey}?translations=45&language=ru&fields=text_uthmani,translations`,
//     }),
//   }),
// });

// export const {
//   useGetAyahsQuery,
//   useGetSurahNameQuery,
//   useGetTransliterationQuery,
//   useGetAudioQuery,
//   useGetAyahByIdQuery,
// } = quranApi;
