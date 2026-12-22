import { Link } from 'react-router-dom'
import { BookOpen, Search } from 'lucide-react'
import { ROUTE } from 'shared/lib/constants'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './CustomWidget.module.scss'

export const CustomWidget = () => {
  const { t } = useTranslation()

  return (
    <div className={styles.actions}>
      <Link to={`/${ROUTE.READER}`} className={styles.primary}>
        <BookOpen size={18} aria-hidden="true" />
        {t('Читать Коран')}
      </Link>
      <Link to={`/${ROUTE.SEARCH}`} className={styles.secondary}>
        <Search size={18} aria-hidden="true" />
        {t('Найти аяты')}
      </Link>
    </div>
  )
}
