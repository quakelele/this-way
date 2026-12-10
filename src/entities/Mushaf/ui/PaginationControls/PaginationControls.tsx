import { Divider } from 'antd'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './PaginationControls.module.scss'

interface Props {
  page: number
  setPage: (page: number) => void
}

export const PaginationControls = ({ page, setPage }: Props) => {
  const { t } = useTranslation()
  return (
    <>
      <Divider className={styles.divider} />
      <nav className={styles.pagination} aria-label={t('Мусхаф')}>
        <button className={styles.paginationButton} type="button" disabled={page >= 604}
          onClick={() => setPage(page + 1)}
          aria-label={t('Следующая страница')}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <span className={styles.pageNumber}>{t('Страница')} {page}</span>
        <button className={styles.paginationButton} type="button" disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          aria-label={t('Предыдущая страница')}>
          <ChevronRight aria-hidden="true" />
        </button>
      </nav>
    </>
  )
}
