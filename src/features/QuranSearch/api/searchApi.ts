import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { SearchFormTypes, SearchResponse } from 'shared/model/types'

export const searchApi = createApi({
  reducerPath: 'searchApi',
  tagTypes: ['Aya'],
  baseQuery: fetchBaseQuery({
    baseUrl: 'https://api.quran.com/api/v4/search',
    timeout: 15000,
  }),
  endpoints: build => ({
    getAya: build.infiniteQuery<SearchResponse, SearchFormTypes, number>({
      query: ({ queryArg: { searchText, selectedLanguage, translationId }, pageParam }) => ({
        url: '',
        params: { q: searchText, language: selectedLanguage, translations: translationId, size: 5, page: pageParam },
      }),
      infiniteQueryOptions: {
        initialPageParam: 1,
        getNextPageParam: (lastPage, _allPages, lastPageParam) => {
          const totalPages = lastPage?.search?.total_pages
          return lastPageParam < totalPages ? lastPageParam + 1 : undefined
        },
        getPreviousPageParam: (_firstPage, _allPages, firstPageParam) => {
          return firstPageParam > 1 ? firstPageParam - 1 : undefined
        },
      },
      providesTags: [{ type: 'Aya', id: 'LIST' }],
    }),
  }),
})

export const { useGetAyaInfiniteQuery } = searchApi


