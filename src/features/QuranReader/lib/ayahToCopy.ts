import { surahOptions } from '../constants/surahs'
import { optionsQuranReader } from './optionsQuranReader'

/** The ayah as it is sent to other people: where it is from, the words, and whose translation it is. */
export const ayahToCopy = (verseKey: string, text: string, translation: number, t: (key: string) => string) => {
  const [chapter, verse] = verseKey.split(':').map(Number)
  const surah = surahOptions[chapter - 1]?.label.russian ?? ''
  const option = optionsQuranReader.find(({ value }) => value === translation)
  const isRussian = option?.localLanguage === 'ru'
  const translator = isRussian ? /\((.+)\)/.exec(option.label)?.[1] : undefined
  // The ayah may stop in the middle of a sentence, and the quotes inside need no others around them.
  const words = text.replace(/,$/, '')
  return [
    isRussian ? `Сура ${chapter} «${surah}», аят ${verse}` : `${t(surah)}, ${verseKey}`,
    /[«“"]/.test(words) ? words : isRussian ? `«${words}»` : `“${words}”`,
    translator && `Перевод: ${translator}`,
  ].filter(Boolean).join('\n\n')
}
