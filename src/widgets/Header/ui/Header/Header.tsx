import { useEffect, useLayoutEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { toggleTheme } from 'app/store/slice/themeSlice'
import { Bookmark, BookOpen, Moon, Sun } from 'lucide-react'
import styles from './Header.module.scss'
import { hrefFor, isSelected, navItems } from 'features/Navigation/lib/navConfig'
import headerStyles from 'features/Navigation/styles/Header_v2.module.scss'
import { useTranslation } from 'shared/hooks/useTranslation'
import { SlidingThumb } from 'shared/ui/SlidingThumb/SlidingThumb'
import { ROUTE } from 'shared/lib/constants'
import { ChangeLanguage } from '../../../../features/ChangeLanguage/ui/ChangeLanguage'
import { useVisibleInScroll } from 'shared/hooks/useVisibleInScroll'
import { CoffeeButton } from 'features/Support/ui/CoffeeButton'

/** How wide the scrollbar is. Not a whole number when the page is zoomed. */
const measureScrollbar = () => {
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;width:50px;height:50px;overflow-y:scroll'
  const inside = probe.appendChild(document.createElement('div'))
  document.body.append(probe)
  document.documentElement.style.setProperty('--scrollbar-w', `${50 - inside.getBoundingClientRect().width}px`)
  probe.remove()
}

/** Seen only on a computer: phones and tablets have the tabs at the bottom instead. */
export const Header = () => {
  const isVisible = useVisibleInScroll()
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const isDark = useSelector((state: RootState) => state.theme.mode) === 'dark'
  const { pathname } = useLocation()

  useLayoutEffect(() => {
    measureScrollbar()
    window.addEventListener('resize', measureScrollbar)
    return () => window.removeEventListener('resize', measureScrollbar)
  }, [])

  // The reader's toolbar is hidden together with the header, on phones too.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-bars-hidden', !isVisible)
  }, [isVisible])

  return (
    <div className={`${headerStyles.header} ${isVisible ? headerStyles.visible : headerStyles.hidden}`}>
      <header className={styles.header} data-site-header>
        <Link to={ROUTE.HOME} className={styles.logo}>
          <BookOpen size={23} aria-hidden="true" />
          ThisWay
        </Link>
        <nav className={styles.desktopNav} aria-label={t('Меню')}>
          <SlidingThumb name="menu" />
          {navItems.map(item => (
            <Link key={item.path} to={hrefFor(item.path)} aria-current={isSelected(item.path, pathname) ? 'page' : undefined}>
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className={styles.rightSection}>
          <CoffeeButton className={styles.headerAction} />
          <Link to={`/${ROUTE.BOOKMARK}`} className={styles.headerAction} aria-label={t('Закладки')}>
            <Bookmark size={19} aria-hidden="true" />
          </Link>
          <button type="button" className={styles.headerAction} onClick={() => dispatch(toggleTheme())}
            aria-label={t(isDark ? 'Светлая тема' : 'Тёмная тема')} title={t(isDark ? 'Светлая тема' : 'Тёмная тема')}>
            {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <ChangeLanguage />
        </div>
      </header>
    </div>
  )
}
