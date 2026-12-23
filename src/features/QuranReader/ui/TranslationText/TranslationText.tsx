import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Bookmark, BookOpen } from 'lucide-react'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import type { AyahTools } from 'features/Tafsir/model/types'
import { TafsirSheet } from 'features/Tafsir/ui/TafsirSheet'
import { TafsirSide } from 'features/Tafsir/ui/TafsirSide'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { holdBars } from 'shared/hooks/useVisibleInScroll'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ayahCount } from '../../lib/ayahNumber'
import { readingArea } from '../../lib/readingArea'
import type { Verses } from '../../model/types'
import styles from './TranslationText.module.scss'

interface TranslationTextProps {
  chapterId: number
  verses: Verses[]
  locale?: string
  /** The ayah in the player. */
  activeVerse?: string
  toolsFor: (verse: Verses) => AyahTools
  /** Asks for the ayahs after or before the loaded ones. */
  onNeedMore: (verseNumber: number) => void
}

const elementOf = (verseKey: string) => document.getElementById(`ayah-${verseKey}`)

const translationOf = (verse?: Verses) => {
  const text = verse?.translations?.[0]?.text
  return text ? stripHtml(text).trim() : undefined
}

/** The translation as in a book: no cards, a tap on an ayah opens its explanation. */
export const TranslationText = ({ chapterId, verses, locale, activeVerse, toolsFor, onNeedMore }: TranslationTextProps) => {
  const { t } = useTranslation()
  const isWide = useMediaQuery('(min-width: 1024px)')
  const [selected, setSelected] = useState<string | null>(null)
  // Stays while the sheet slides away, so that it does not become empty.
  const [shown, setShown] = useState<string | null>(null)
  const anchor = useRef<{ verseKey: string; top: number } | null>(null)
  const goTo = useRef<string | null>(null)
  // The tafsir is in Russian, so it goes with the Russian translation.
  const explained = locale === 'ru'

  const select = (verseKey: string | null) => {
    // The text gets narrower beside the tafsir, and the ayah must not move from under the pointer.
    const kept = verseKey ?? selected
    const top = kept && elementOf(kept)?.getBoundingClientRect().top
    if (kept && typeof top === 'number') anchor.current = { verseKey: kept, top }
    setSelected(verseKey)
    if (verseKey) setShown(verseKey)
  }

  useLayoutEffect(() => {
    const kept = anchor.current
    anchor.current = null
    const top = kept && elementOf(kept.verseKey)?.getBoundingClientRect().top
    if (!kept || typeof top !== 'number' || Math.abs(top - kept.top) < 1) return
    holdBars()
    window.scrollBy({ top: top - kept.top, behavior: 'instant' })
  }, [selected])

  const step = (verseNumber: number) => {
    const verseKey = `${chapterId}:${verseNumber}`
    goTo.current = verseKey
    setSelected(verseKey)
    setShown(verseKey)
  }

  // The next ayah may not be loaded yet: then it is shown as soon as it comes.
  useEffect(() => {
    const verseKey = goTo.current
    if (!verseKey) return
    const element = elementOf(verseKey)
    if (!element) {
      onNeedMore(Number(verseKey.split(':')[1]))
      return
    }
    goTo.current = null
    const { top, bottom } = element.getBoundingClientRect()
    const area = readingArea()
    if (top >= area.top && bottom <= area.bottom) return
    holdBars()
    element.scrollIntoView({ block: 'start' })
  }, [selected, verses, onNeedMore])

  const verse = verses.find(item => item.verse_key === shown)
  const number = Number(shown?.split(':')[1])
  const tafsir = shown ? {
    verseKey: shown, translation: translationOf(verse), explained, ayah: verse && toolsFor(verse), onClose: () => select(null),
  } : null

  return (
    <>
      <p className={styles.hint}>
        <BookOpen size={16} aria-hidden="true" />
        {t(explained ? 'Нажмите на аят, чтобы открыть тафсир' : 'Нажмите на аят, чтобы послушать его или сохранить')}
      </p>
      <div className={styles.text} data-plain-text>
        {verses.map((item, index) => {
          const { verse_key, verse_number, page_number } = item
          const { bookmarked, onBookmark } = toolsFor(item)
          const bookmarkLabel = t(bookmarked ? 'Удалить закладку' : 'Добавить закладку')
          const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            select(verse_key)
          }
          // Before the first loaded ayah only if the page is known to begin there.
          const pageBegins = index ? verses[index - 1].page_number !== page_number : verse_number === 1
          return (
            <Fragment key={item.id}>
              {pageBegins && <p className={styles.page}>{t('Страница')} {page_number}</p>}
              <article className={styles.ayah} id={`ayah-${verse_key}`} tabIndex={-1} aria-label={verse_key}
                data-playing={activeVerse === verse_key || undefined} data-selected={selected === verse_key || undefined}>
                <div className={styles.button} role="button" tabIndex={0} aria-haspopup={isWide ? undefined : 'dialog'}
                  onKeyDown={onKeyDown}
                  // The end of selecting the text to copy it is not a tap.
                  onClick={() => { if (window.getSelection()?.isCollapsed ?? true) select(verse_key) }}>
                  <span className={styles.number}>{verse_number}</span>
                  <span lang={locale}>{translationOf(item)}</span>
                </div>
                <button type="button" className={styles.mark} onClick={onBookmark} aria-pressed={bookmarked}
                  aria-label={`${bookmarkLabel} · ${verse_key}`} title={bookmarkLabel}>
                  <Bookmark size={18} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </article>
            </Fragment>
          )
        })}
      </div>
      {tafsir && !isWide && <TafsirSheet {...tafsir} open={!!selected} />}
      {tafsir && isWide && selected && (
        <TafsirSide {...tafsir}
          onPrevious={number > 1 ? () => step(number - 1) : undefined}
          onNext={number < ayahCount(chapterId) ? () => step(number + 1) : undefined} />
      )}
    </>
  )
}
