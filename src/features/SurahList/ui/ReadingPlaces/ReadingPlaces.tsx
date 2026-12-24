import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, History, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'shared/hooks/useTranslation'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import {
  acceptOffer, dismissOffer, placePath, removePlace, restorePlace, usePlaceOffer, useReadingPlaces,
} from 'features/QuranReader/lib/readingPosition'
import type { ReadingPlace, ReadingPosition } from 'features/QuranReader/lib/readingPosition'
import { dayLabel } from '../../lib/dayLabel'
import styles from './ReadingPlaces.module.scss'

/** The latest place and two before it: one row on a computer. */
const SHOWN = 3
const MOVE = { type: 'spring', duration: 0.4, bounce: 0 } as const
/** The place and the words that it is removed change one another. */
const SWAP = {
  initial: { opacity: 0, x: 12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -12 },
  transition: { duration: 0.16 },
}

/** The saved places in the reading. They are removed only by the reader. */
export const ReadingPlaces = () => {
  const { t } = useTranslation()
  const places = useReadingPlaces()
  const offer = usePlaceOffer()
  const [showAll, setShowAll] = useState(false)
  const [removed, setRemoved] = useState<{ place: ReadingPlace; index: number } | null>(null)

  const surahOf = ({ verseKey }: ReadingPosition) => {
    const chapter = verseKey.split(':')[0]
    return `${chapter}. ${t(surahOptions[Number(chapter) - 1]?.label.russian ?? '')}`
  }
  const spotOf = ({ verseKey, page }: ReadingPosition) => page
    ? `${t('Мусхаф')}, ${t('Страница').toLowerCase()} ${page}`
    : `${t('Аят').toLowerCase()} ${verseKey.split(':')[1]}`

  // The removed place keeps its cell, so that the others do not move under the finger.
  const cells = [...places]
  if (removed) cells.splice(removed.index, 0, removed.place)
  const hidden = cells.length - SHOWN

  return (
    <>
      <ul className={styles.places} aria-label={t('Места чтения')} hidden={!cells.length}>
        <AnimatePresence initial={false}>
          {(showAll ? cells : cells.slice(0, SHOWN)).map((place, index) => {
            const isRemoved = place === removed?.place
            const isLast = index === 0 && !isRemoved
            const name = `${surahOf(place)}, ${spotOf(place)}`
            const time = place.time > 0 && dayLabel(place.time, t)
            return (
              <motion.li key={`${place.verseKey}/${place.page ?? ''}`} layout="position" transition={MOVE}
                data-last={isLast || undefined} data-removed={isRemoved || undefined}
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <AnimatePresence mode="wait" initial={false}>
                  {isRemoved ? (
                    <motion.div key="removed" className={styles.cell} role="status" {...SWAP}>
                      <span>{t('Место чтения убрано')}</span>
                      <button type="button" onClick={() => { restorePlace(removed.place, removed.index); setRemoved(null) }}>
                        {t('Вернуть')}
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div key="place" className={styles.cell} {...SWAP}>
                      <Link to={placePath(place)}>
                        {isLast ? <BookOpen size={22} aria-hidden="true" /> : <History size={22} aria-hidden="true" />}
                        <span>
                          <strong>{isLast ? t('Продолжить чтение') : surahOf(place)}</strong>
                          {isLast ? name : spotOf(place)}{time && <> · <time>{time}</time></>}
                        </span>
                      </Link>
                      <button type="button" onClick={() => { removePlace(place); setRemoved({ place, index: places.indexOf(place) }) }}
                        aria-label={`${t('Убрать место чтения')} · ${name}`} title={t('Убрать место чтения')}>
                        <X size={18} aria-hidden="true" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {hidden > 0 && (
        <button type="button" className={styles.more} aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t('Свернуть') : `${t('Показать ещё')} ${hidden}`}
        </button>
      )}

      <AnimatePresence>
      {offer && (
        <motion.div className={styles.offer} role="status" transition={MOVE}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}>
          <p>
            <strong>{t('Сохранить место чтения?')}</strong>
            {surahOf(offer)}, {spotOf(offer)}. {t('Прежние места останутся')}
          </p>
          <div>
            <button type="button" onClick={dismissOffer}>{t('Не нужно')}</button>
            <button type="button" onClick={() => { setRemoved(null); acceptOffer(offer) }}>{t('Сохранить')}</button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  )
}
