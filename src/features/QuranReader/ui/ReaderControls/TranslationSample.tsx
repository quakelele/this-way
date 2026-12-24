import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { useGetVerseQuery } from '../../api/quranApi'
import { useHyphenation } from '../../hooks/useHyphenation'
import { lookAttributes } from '../../lib/textLook'
import type { TextLook } from '../../lib/textLook'
import { AyahRow } from '../AyahFlow/AyahRow'
import flow from '../AyahFlow/AyahFlow.module.scss'
import styles from './TranslationSample.module.scss'

interface TranslationSampleProps {
  look: TextLook
  translation: number
  locale?: string
}

/** Two ayahs in the styles of the page: every setting is seen in them at once. */
export const TranslationSample = ({ look, translation, locale }: TranslationSampleProps) => {
  const hyphenate = useHyphenation(locale)
  const { data: first } = useGetVerseQuery({ verseKey: '2:11', translation })
  const { data: second } = useGetVerseQuery({ verseKey: '2:12', translation })
  const textOf = (data: typeof first) => hyphenate(stripHtml(data?.verse.translations?.[0]?.text ?? '').trim())
  return (
    <div className={styles.sample} inert aria-hidden="true">
      <div className={flow.flow} {...lookAttributes(look)}>
        <div className={`${styles.text} ${flow.rows}`}>
          {first && <AyahRow isSample bookmarked verseKey="2:11" text={textOf(first)} locale={locale} />}{' '}
          {second && <AyahRow isSample bookmarked={false} verseKey="2:12" text={textOf(second)} locale={locale} />}
        </div>
      </div>
    </div>
  )
}
