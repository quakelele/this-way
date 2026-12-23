import { surahOptions } from 'features/QuranReader/constants/surahs'
import { normalize } from 'shared/lib/normalize'
import type { SurahType } from '../model/types'

/** By the number or by any of the names of a surah. */
export const filterSurahs = (chapters: SurahType[] | undefined, search: string) => {
  const filter = normalize(search)
  return chapters?.filter(surah => {
    const option = surahOptions[surah.id - 1]?.label
    return [String(surah.id), surah.name_arabic, surah.name_simple, surah.name_complex,
      surah.translated_name.name, option?.russian, option?.azerbaijani]
      .some(value => value && normalize(value).includes(filter))
  })
}
