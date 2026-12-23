import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useTranslation } from 'shared/hooks/useTranslation'
import type { SurahType } from 'features/SurahList/model/types'
import styles from './SurahCard.module.scss'

export const SurahCard = ({
  id, revelation_place, name_arabic, verses_count, badge, note, to = `/${id}`,
}: SurahType & { badge?: ReactNode; note?: ReactNode; to?: string }) => {
  const { t } = useTranslation()
  return (
    <Link to={to} className={styles.card}>
      <span className={styles.number}>{badge ?? id}</span>
      <span className={styles.content}>
        <span className={styles.name}>{t(surahOptions[id - 1].label.russian)}</span>
        <span className={styles.meta}>
          {note ?? `${verses_count} ${t('аятов')} · ${t(revelation_place === 'makkah' ? 'Мекканская' : 'Мединская')}`}
        </span>
      </span>
      <span className={styles.arabic} lang="ar" dir="rtl">{name_arabic}</span>
    </Link>
  )
}
