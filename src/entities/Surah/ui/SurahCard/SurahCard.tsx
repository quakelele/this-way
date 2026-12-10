import { Link } from 'react-router-dom'
import { useTranslation } from 'shared/hooks/useTranslation'
import type { SurahType } from 'features/SurahList/model/types'
import styles from './SurahCard.module.scss'

export const SurahCard = ({
  id, revelation_place, name_arabic, translated_name, verses_count,
}: SurahType) => {
  const { t } = useTranslation()
  return (
    <Link to={`/${id}`} className={styles.card}>
      <span className={styles.number}>{id}</span>
      <span className={styles.content}>
        <span className={styles.name}>{translated_name.name}</span>
        <span className={styles.meta}>
          {verses_count} {t('аятов')} · {t(revelation_place === 'makkah' ? 'Мекканская' : 'Мединская')}
        </span>
      </span>
      <span className={styles.arabic} lang="ar" dir="rtl">{name_arabic}</span>
    </Link>
  )
}
