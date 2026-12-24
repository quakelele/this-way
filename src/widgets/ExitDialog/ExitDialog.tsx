import { useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { canLeave, isLeaving, leave, stay, subscribeLeaving } from 'shared/lib/backGuard'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './ExitDialog.module.scss'

/** Asked when the "back" of a phone is about to leave the app. */
export const ExitDialog = () => {
  const { t } = useTranslation()
  const open = useSyncExternalStore(subscribeLeaving, isLeaving)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className={styles.mask} onClick={stay}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <motion.div className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="exit-title"
            onClick={event => event.stopPropagation()}
            onKeyDown={event => { if (event.key === 'Escape') stay() }}
            initial={{ y: 24, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: 0.98 }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}>
            <h2 id="exit-title">{t('Выйти из приложения?')}</h2>
            {!canLeave() && <p>{t('Чтобы выйти, нажмите «Назад» ещё раз')}</p>}
            <div className={styles.actions}>
              {canLeave() && <button type="button" onClick={leave}>{t('Выйти')}</button>}
              <button type="button" className={styles.stay} onClick={stay} autoFocus>{t('Остаться')}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
