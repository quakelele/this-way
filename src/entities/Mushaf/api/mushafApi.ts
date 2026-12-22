import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { withWordAudio } from 'shared/lib/wordAudio'
import type { MushafPageData } from '../model/types'

export const mushafApi = createApi({
  reducerPath: 'mushafApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'https://api.quran.com/api/v4/', timeout: 15000 }),
  endpoints: builder => ({
    getMushafPage: builder.query<MushafPageData, number>({
      query: page => ({
        url: `verses/by_page/${page}`,
        params: {
          mushaf: 1,
          words: true,
          word_fields: 'text_uthmani,code_v2,audio_url,page_number,line_number',
          per_page: 50,
        },
      }),
      transformResponse: (data: MushafPageData) => ({ ...data, verses: data.verses.map(withWordAudio) }),
    }),
  }),
})

export const { useGetMushafPageQuery } = mushafApi
