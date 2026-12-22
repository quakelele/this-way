import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { withWordAudio } from 'shared/lib/wordAudio'
import type { MushafPageData, MushafVerse } from '../model/types'

/**
 * The API picks the ayahs of a page by one edition of the mushaf and places their words by another.
 * On these pages some ayahs come only with a neighbour: the next page or the previous one.
 */
const WITH_NEXT = [120, 121, 122, 531, 532, 533, 564, 567, 569, 575, 583]
const WITH_PREVIOUS = [145, 586, 588, 589, 590, 592, 593, 594, 595, 596, 597, 598, 599, 600]

const pagesToLoad = (page: number) => [
  page, ...(WITH_NEXT.includes(page) ? [page + 1] : []), ...(WITH_PREVIOUS.includes(page) ? [page - 1] : []),
]

export const mushafApi = createApi({
  reducerPath: 'mushafApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'https://api.quran.com/api/v4/', timeout: 15000 }),
  endpoints: builder => ({
    /** The ayahs that have at least one word on the page, in their order. */
    getMushafPage: builder.query<{ verses: MushafVerse[] }, number>({
      queryFn: async (page, _api, _options, baseQuery) => {
        const responses = await Promise.all(pagesToLoad(page).map(number => baseQuery({
          url: `verses/by_page/${number}`,
          params: {
            mushaf: 1,
            words: true,
            word_fields: 'text_uthmani,code_v2,audio_url,page_number,line_number',
            per_page: 50,
          },
        })))
        const failed = responses.find(response => response.error)
        if (failed?.error) return { error: failed.error }
        const verses = responses
          .flatMap(response => (response.data as MushafPageData).verses)
          .filter(verse => verse.words.some(word => word.page_number === page))
          .sort((a, b) => a.id - b.id)
        return { data: { verses: verses.map(withWordAudio) } }
      },
    }),
  }),
})

export const { useGetMushafPageQuery } = mushafApi
