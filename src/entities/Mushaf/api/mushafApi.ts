import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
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
          word_fields: 'text_uthmani,audio_url,page_number,line_number',
          per_page: 50,
        },
      }),
    }),
  }),
})

export const { useGetMushafPageQuery } = mushafApi
