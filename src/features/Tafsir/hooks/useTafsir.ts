import { useGetTafsirQuery } from 'features/QuranReader/api/quranApi'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useCopy } from 'shared/hooks/useCopy'
import { useTranslation } from 'shared/hooks/useTranslation'
import { splitParagraphs } from '../lib/splitParagraphs'

const AUTHOR = 'Абдуррахман ас-Саади'

/**
 * The explanation of an ayah and the ways to pass it on.
 * It is only in Russian: with another translation there is the ayah alone.
 */
export const useTafsir = (verseKey: string, translation?: string, explained = true) => {
  const { t } = useTranslation()
  const { currentData, isError, isFetching, refetch } = useGetTafsirQuery(verseKey, { skip: !explained })
  const { copy, copied, label } = useCopy()
  const verses = currentData?.verseKeys ?? []
  const range = verses.length > 1 ? `${verses[0]}–${verses[verses.length - 1].split(':')[1]}` : null
  const paragraphs = currentData ? splitParagraphs(currentData.text) : []

  // Whoever gets the text sees which ayah it is about and whose words these are.
  const [chapter, verse] = verseKey.split(':').map(Number)
  const surah = surahOptions[chapter - 1]?.label.russian ?? ''
  const title = explained ? `Сура ${chapter} «${surah}», аят ${verse}` : `${t(surah)}, ${verseKey}`
  const message = [
    title,
    translation && `«${translation}»`,
    explained && `Толкование: ${AUTHOR}${range ? ` (общее для аятов ${range})` : ''}`,
    ...paragraphs,
  ].filter(Boolean).join('\n\n')

  const share = async () => {
    try {
      // Without a link: WhatsApp sends only the link when it gets both.
      await navigator.share({ title, text: message })
    } catch {
      // The reader closed the list of apps.
    }
  }

  return {
    range, paragraphs, loaded: !!currentData, failed: isError && !isFetching, retry: () => void refetch(),
    /** There is something to pass on. */
    ready: explained ? !!paragraphs.length : !!translation,
    copy: () => void copy(message), copied, copyLabel: label,
    // Some computer browsers cannot share.
    share: 'share' in navigator ? () => void share() : undefined,
  }
}
