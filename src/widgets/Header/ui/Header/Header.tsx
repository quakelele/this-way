/* Header_V2.tsx */
import React, { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { toggleTheme } from 'app/store/slice/themeSlice'
import { Bookmark, BookOpen, Headphones, Menu, Moon, Sun, X } from 'lucide-react'
import classNames from 'classnames'
import styles from './Header.module.scss'
import { navItems } from 'features/Navigation/lib/navConfig'
import headerStyles from 'features/Navigation/styles/Header_v2.module.scss'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useLocation } from 'react-router'
import { ROUTE } from 'shared/lib/constants'
import { ChangeLanguage } from '../../../../features/ChangeLanguage/ui/ChangeLanguage'
import { useVisibleInScroll } from 'shared/hooks/useVisibleInScroll'
import { CoffeeButton } from 'features/Support/ui/CoffeeButton'
import { useQuranPlayer } from 'features/QuranPlayer/model/playerContext'

export const Header: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const isVisible = useVisibleInScroll()
  const { t } = useTranslation()
  const { setExpanded } = useQuranPlayer()
  const dispatch = useDispatch()
  const isDark = useSelector((state: RootState) => state.theme.mode) === 'dark'

  const location = useLocation()
  const isReading = /^\/\d+$/.test(location.pathname)
  const hrefFor = (path: string) => path === ROUTE.PRAYER ? ROUTE.HOME : `/${path}`
  const isSelected = (path: string) =>
    location.pathname === hrefFor(path) ||
    (path === ROUTE.PRAYER && location.pathname === `/${ROUTE.PRAYER}`) ||
    (path === ROUTE.READER && isReading)
  const isShown = isVisible || drawerOpen

  // The reader's toolbar is hidden together with the header.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-bars-hidden', !isShown)
  }, [isShown])

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!drawerOpen) return

    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => {
      if (desktop.matches) setDrawerOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      setDrawerOpen(false)
      burgerRef.current?.focus()
    }

    desktop.addEventListener('change', closeOnDesktop)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [drawerOpen])

  return (
    <div
      className={`${headerStyles.header} ${
        isShown ? headerStyles.visible : headerStyles.hidden
      } ${drawerOpen ? headerStyles.withDrawer : ''}`}
      >
      <header className={styles.header} data-site-header>
        <div className={styles.leftSection}>
          <button
            ref={burgerRef}
            className={styles.burger}
            onClick={() => setDrawerOpen(open => !open)}
            aria-controls="site-drawer"
            aria-expanded={drawerOpen}
            aria-label={t('Меню')}>
            {drawerOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
          <Link
            to={ROUTE.HOME}
            onClick={() => setDrawerOpen(false)}
            className={styles.logo}>
           <BookOpen size={23} aria-hidden="true" />
           ThisWay
          </Link>
        </div>
        <nav className={styles.desktopNav} aria-label={t('Меню')}>
          {navItems.map(item => {
            return <Link key={item.path} to={hrefFor(item.path)} aria-current={isSelected(item.path) ? 'page' : undefined}>
              {t(item.label)}
            </Link>
          })}
        </nav>
        <div className={styles.rightSection}>
          <CoffeeButton className={styles.headerAction} />
          <Link to={`/${ROUTE.BOOKMARK}`} className={styles.headerAction} aria-label={t('Закладки')}>
            <Bookmark size={19} aria-hidden="true" />
          </Link>
          <button type="button" className={styles.headerAction} aria-label={t('Аудиоплеер')}
            aria-haspopup="dialog" onClick={() => { setDrawerOpen(false); setExpanded(true) }}>
            <Headphones size={19} aria-hidden="true" />
          </button>
          <button type="button" className={styles.headerAction} onClick={() => dispatch(toggleTheme())}
            aria-label={t(isDark ? 'Светлая тема' : 'Тёмная тема')} title={t(isDark ? 'Светлая тема' : 'Тёмная тема')}>
            {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
          </button>
          <ChangeLanguage />
        </div>
      </header>

      <div
        className={classNames(styles.backdrop, {
          [styles.visible]: drawerOpen,
        })}
        onClick={() => setDrawerOpen(false)}
      />

      <nav
        id="site-drawer"
        aria-label={t('Меню')}
        inert={!drawerOpen}
        className={classNames(styles.drawer, { [styles.open]: drawerOpen })}>
        <div className={styles.drawerContent}>
          <div className={styles.ayahWidget}>
            <p className={styles.ayahText} lang="ar" dir="rtl">
              ٱلْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ
            </p>
            <span className={styles.ayahRef}>(1:1)</span>
          </div>
          <ul className={styles.navList}>
            {navItems.map(item => (
              <li
                key={item.path}
                className={styles.navItem}>
                <Link
                  to={hrefFor(item.path)}
                  aria-current={isSelected(item.path) ? 'page' : undefined}
                  onClick={() => setDrawerOpen(false)}
                  className={styles.navLink}>
                  <span className={styles.icon} aria-hidden="true">{item.icon}</span>
                  <span className={styles.label}>{t(item.label)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </div>
  )
}
