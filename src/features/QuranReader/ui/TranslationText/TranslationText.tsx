import { Fragment, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { AnimatePresence } from 'framer-motion'
import { BookOpen } from 'lucide-react'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import type { AyahTools } from 'features/Tafsir/model/types'
import { TafsirSheet } from 'features/Tafsir/ui/TafsirSheet'
import { TafsirSide } from 'features/Tafsir/ui/TafsirSide'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { holdBars } from 'shared/hooks/useVisibleInScroll'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ayahCount } from '../../lib/ayahNumber'
import { readingArea } from '../../lib/readingArea'
import { ayahToCopy } from '../../lib/ayahToCopy'
import { withoutHyphens } from '../../lib/hyphenate'
import type { PageStyle } from '../../lib/pageStyles'
import { lookAttributes } from '../../lib/textLook'
import type { TextLook } from '../../lib/textLook'
import { surahOptions } from '../../constants/surahs'
import type { HoldPoint } from '../../hooks/useHold'
import { useHyphenation } from '../../hooks/useHyphenation'
import type { Verses } from '../../model/types'
import { AyahRow } from '../AyahFlow/AyahRow'
import flow from '../AyahFlow/AyahFlow.module.scss'
import { AyahMenu } from '../AyahMenu/AyahMenu'
import { Medallion } from './Medallion'
import styles from './TranslationText.module.scss'

interface TranslationTextProps {
  chapterId: number
  verses: Verses[]
  locale?: string
  /** The number of the translation. */
  translation: number
  /** The ayah in the player. */
  activeVerse?: string
  pageStyle: PageStyle
  textLook: TextLook
  /** The page of the mushaf being read: its edges are brighter. */
  pageInView?: number
  toolsFor: (verse: Verses) => AyahTools
  /** Asks for the ayahs after or before the loaded ones. */
  onNeedMore: (verseNumber: number) => void
}

const elementOf = (verseKey: string) => document.getElementById(`ayah-${verseKey}`)

const translationOf = (verse?: Verses) => {
  const text = verse?.translations?.[0]?.text
  return text ? stripHtml(text).trim() : undefined
}

/** The ayahs by the pages of the mushaf, and the pages by the juz they begin in. */
const juzsOf = (verses: Verses[]) => {
  const juzs: { juz: number; pages: { page: number; verses: Verses[] }[] }[] = []
  for (const verse of verses) {
    const pages = juzs[juzs.length - 1]?.pages
    const last = pages?.[pages.length - 1]
    if (last?.page === verse.page_number) {
      last.verses.push(verse)
      continue
    }
    const page = { page: verse.page_number, verses: [verse] }
    if (juzs[juzs.length - 1]?.juz === verse.juz_number) pages.push(page)
    else juzs.push({ juz: verse.juz_number, pages: [page] })
  }
  return juzs
}

/** The translation as in a book: no cards, a tap on an ayah opens its explanation. */
export const TranslationText = ({
  chapterId, verses, locale, translation, activeVerse, pageStyle, textLook, pageInView, toolsFor, onNeedMore,
}: TranslationTextProps) => {
  const { t } = useTranslation()
  // On a narrower screen the tafsir would cover the words: there it opens in a window.
  const isWide = useMediaQuery('(min-width: 1280px)')
  const hyphenate = useHyphenation(locale)
  const [selected, setSelected] = useState<string | null>(null)
  // Stays while the sheet slides away, so that it does not become empty.
  const [shown, setShown] = useState<string | null>(null)
  // The menu of an ayah: it stays the same while it closes.
  const [menu, setMenu] = useState<{ verse: Verses; point: HoldPoint; open: boolean } | null>(null)
  const isTouch = useMediaQuery('(hover: none)')
  const goTo = useRef<string | null>(null)
  // The tafsir is in Russian, so it goes with the Russian translation.
  const explained = locale === 'ru'

  const select = (verseKey: string | null) => {
    setSelected(verseKey)
    if (verseKey) setShown(verseKey)
  }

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

  // The places where the words may be broken are not a part of the text.
  useEffect(() => {
    const onCopy = (event: ClipboardEvent) => {
      const copied = window.getSelection()?.toString() ?? ''
      const text = withoutHyphens(copied)
      if (text === copied) return
      event.clipboardData?.setData('text/plain', text)
      event.preventDefault()
    }
    document.addEventListener('copy', onCopy)
    return () => document.removeEventListener('copy', onCopy)
  }, [])

  // The right button is for the menu of an ayah, so beside the ayahs it does nothing. The menu of the browser
  // stays where it is of use: to open a link in a new tab, to paste, to copy the selected words.
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const isOfUse = event.target instanceof Element && event.target.closest('a, input, textarea')
      if (!isOfUse && window.getSelection()?.isCollapsed !== false) event.preventDefault()
    }
    document.addEventListener('contextmenu', onContextMenu)
    return () => document.removeEventListener('contextmenu', onContextMenu)
  }, [])

  const juzs = juzsOf(verses)
  const verse = verses.find(item => item.verse_key === shown)
  const number = Number(shown?.split(':')[1])
  const tafsir = shown ? {
    verseKey: shown, translation: translationOf(verse), explained, ayah: verse && toolsFor(verse), onClose: () => select(null),
  } : null

  const renderAyah = (item: Verses) => {
    const { verse_key } = item
    const { bookmarked, onBookmark } = toolsFor(item)
    return (
      // The space keeps the ayahs of the book apart.
      <Fragment key={item.id}>
        <AyahRow verseKey={verse_key} text={hyphenate(translationOf(item) ?? '')} locale={locale}
          bookmarked={bookmarked} playing={activeVerse === verse_key} selected={selected === verse_key}
          opensDialog={!isWide} onOpen={() => select(verse_key)} onBookmark={onBookmark}
          onMenu={point => setMenu({ verse: item, point, open: true })} />{' '}
      </Fragment>
    )
  }

  return (
    <>
      <p className={styles.hint}>
        <BookOpen size={16} aria-hidden="true" />
        <span>
          {t(explained ? 'Нажмите на аят, чтобы открыть тафсир' : 'Нажмите на аят, чтобы послушать его или сохранить')}.{' '}
          {t(isTouch ? 'Подержите палец на аяте, чтобы добавить в закладки или скопировать' : 'Правая кнопка мыши: закладка и копирование')}
        </span>
      </p>
      <div className={`${styles.text} ${flow.flow}`} data-plain-text data-pages={pageStyle} {...lookAttributes(textLook)}
        style={{ '--num-col': ayahCount(chapterId) > 99 ? '28px' : '20px' } as CSSProperties}>
        {juzs.map(({ juz, pages }) => (
          <div key={juz} className={styles.juz} data-reading={pages.some(({ page }) => page === pageInView) || undefined}>
            <div className={styles.pages}>
              {pages.map(({ page, verses: ayahs }) => (
                <section key={page} className={styles.page} aria-label={`${t('Страница')} ${page}`}
                  data-reading={page === pageInView || undefined}>
                  {pageStyle === 'medallions'
                    ? <Medallion number={page} label={t('Страница')} aside={`${t('Джуз')} ${juz}`} />
                    : <p className={styles.title} aria-hidden="true">{t('Страница')} {page}</p>}
                  <div className={`${styles.ayahs} ${flow.rows}`}>{ayahs.map(renderAyah)}</div>
                </section>
              ))}
            </div>
            {/* One for all the pages of the juz: it stays until the next juz pushes it away. */}
            {pageStyle === 'medallions' && <Medallion number={juz} label={t('Джуз')} />}
          </div>
        ))}
      </div>
      {menu && (
        <AyahMenu open={menu.open} point={menu.point} onClose={() => setMenu(shown => shown && { ...shown, open: false })}
          title={`${t(surahOptions[chapterId - 1].label.russian)}, ${t('Аят').toLowerCase()} ${menu.verse.verse_number}`}
          bookmarked={toolsFor(menu.verse).bookmarked} onBookmark={toolsFor(menu.verse).onBookmark}
          onTafsir={explained ? () => select(menu.verse.verse_key) : undefined}
          textToCopy={ayahToCopy(menu.verse.verse_key, translationOf(menu.verse) ?? '', translation, t)} />
      )}
      {tafsir && !isWide && <TafsirSheet {...tafsir} open={!!selected} />}
      <AnimatePresence>
        {tafsir && isWide && selected && (
          <TafsirSide key="tafsir" {...tafsir}
            onPrevious={number > 1 ? () => step(number - 1) : undefined}
            onNext={number < ayahCount(chapterId) ? () => step(number + 1) : undefined} />
        )}
      </AnimatePresence>
    </>
  )
}
