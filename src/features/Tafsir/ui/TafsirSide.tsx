import { useEffect, useRef } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { Bookmark, Check, ChevronLeft, ChevronRight, Copy, Share2, X } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useTafsir } from '../hooks/useTafsir'
import type { AyahTools } from '../model/types'
import { ListenIcon } from './ListenIcon'
import { TafsirText } from './TafsirText'
import styles from './TafsirSide.module.scss'

interface TafsirSideProps {
  verseKey: string
  translation?: string
  /** Not there until the ayah itself is loaded. */
  ayah?: AyahTools
  explained: boolean
  /** Missing at the beginning and at the end of the surah. */
  onPrevious?: () => void
  onNext?: () => void
  onClose: () => void
}

/** The explanation beside the text on a computer: both can be read at once. */
export const TafsirSide = ({ verseKey, translation, ayah, explained, onPrevious, onNext, onClose }: TafsirSideProps) => {
  const { t } = useTranslation()
  const tafsir = useTafsir(verseKey, translation, explained)
  const text = useRef<HTMLDivElement>(null)
  // While it slides away the page has taken its place already.
  const isPresent = useIsPresent()
  const isStill = useReducedMotion()
  const title = t(explained ? 'Тафсир' : 'Аят')
  const listenLabel = t(ayah?.playing ? 'Пауза' : 'Слушать')
  const bookmarkLabel = t(ayah?.bookmarked ? 'Удалить закладку' : 'Добавить закладку')

  useEffect(() => { text.current?.scrollTo(0, 0) }, [verseKey])

  return (
    <motion.aside className={styles.side} aria-label={`${title} · ${verseKey}`} data-tafsir-side={isPresent || undefined} inert={!isPresent}
      initial={isStill ? false : { x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
      transition={{ duration: isStill ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}>
      <header className={styles.header}>
        <h2>{title}</h2>
        <span className={styles.badge}>{verseKey}</span>
        <button type="button" disabled={!ayah} aria-pressed={!!ayah?.bookmarked} aria-label={bookmarkLabel} title={bookmarkLabel}
          onClick={ayah?.onBookmark}>
          <Bookmark size={18} fill={ayah?.bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
        <button type="button" disabled={!ayah || ayah.loading} aria-busy={ayah?.loading} aria-label={listenLabel} title={listenLabel}
          onClick={ayah?.onPlay}>
          <ListenIcon playing={!!ayah?.playing} loading={!!ayah?.loading} />
        </button>
        <button type="button" aria-label={t('Закрыть')} title={t('Закрыть')} onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <div className={styles.text} ref={text} tabIndex={0} role="group" aria-label={title}>
        {explained ? <TafsirText {...tafsir} /> : <p className={styles.ayah}>{translation}</p>}
        {tafsir.ready && (
          <div className={styles.actions}>
            <button type="button" onClick={tafsir.copy}>
              {tafsir.copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              <span aria-live="polite">{t(tafsir.copyLabel)}</span>
            </button>
            {tafsir.share && (
              <button type="button" onClick={tafsir.share}><Share2 size={16} aria-hidden="true" /> {t('Поделиться')}</button>
            )}
          </div>
        )}
      </div>
      <footer className={styles.footer}>
        <button type="button" disabled={!onPrevious} onClick={onPrevious}>
          <ChevronLeft size={16} aria-hidden="true" /> {t('Предыдущий аят')}
        </button>
        <button type="button" disabled={!onNext} onClick={onNext}>
          {t('Следующий аят')} <ChevronRight size={16} aria-hidden="true" />
        </button>
      </footer>
    </motion.aside>
  )
}
