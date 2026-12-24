import { useLocation } from 'react-router-dom'
import { useTranslation } from 'shared/hooks/useTranslation'
import { SectionLink } from 'shared/ui/SectionLink/SectionLink'
import { ROUTE } from 'shared/lib/constants'
import { hrefFor, isReadingPath, isSelected, tabItems } from '../../lib/navConfig'
import styles from './Navigation.module.scss'

/** The main menu of phones and tablets. A computer has it in the header. */
export const Navigation = () => {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  // A surah has the reader's toolbar in this place, and its link back leads to the tabs.
  if (isReadingPath(pathname)) return null

  return (
    <nav className={styles.tabs} aria-label={t('Меню')} data-tab-bar
      data-glass={isSelected(ROUTE.PRAYER, pathname) || undefined}>
      {tabItems.map(({ path, Icon, label }) => (
        <SectionLink key={path} to={hrefFor(path)} aria-current={isSelected(path, pathname) ? 'page' : undefined}>
          <span><Icon size={20} aria-hidden="true" /></span>
          {t(label)}
        </SectionLink>
      ))}
    </nav>
  )
}
