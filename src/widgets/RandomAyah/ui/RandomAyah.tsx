import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './RandomAyah.module.scss'

export const RandomAyah = () => {
  const { t } = useTranslation()

  return (
    <figure className={styles.quoteCard}>
      <blockquote className={styles.quoteText}>
        <p>«{t('И тот, кто уповает на Аллаха — Он достаточен для него')}»</p>
      </blockquote>
      <figcaption className={styles.quoteRef}>{t('Коран 65:3')}</figcaption>
    </figure>
  )
}
