import type { SurahType } from '../model/types'

/** «1 аят», «83 аята», «128 аятов». */
export const ayahsLabel = (count: number, t: (key: string) => string) => {
  const tens = count % 100
  const ones = count % 10
  const word = tens > 10 && tens < 15 || ones === 0 || ones > 4 ? 'аятов' : ones === 1 ? 'аят' : 'аята'
  return `${count} ${t(word)}`
}

export const surahMeta = (surah: SurahType, t: (key: string) => string) =>
  `${ayahsLabel(surah.verses_count, t)}, ${t(surah.revelation_place === 'makkah' ? 'мекканская' : 'мединская')}`
