import {
  Headphones,
  BookOpen,
  Clock,
  Menu,
} from 'lucide-react'

import { ROUTE } from 'shared/lib/constants'
import { NamesIcon } from '../ui/NamesIcon'

/** The header of a computer. */
export const navItems = [
  { path: ROUTE.READER, label: 'Чтение' },
  { path: ROUTE.SEARCH, label: 'Поиск' },
  { path: ROUTE.PRAYER, label: 'Время молитвы' },
  { path: ROUTE.LISTEN, label: 'Слушать Коран' },
  { path: ROUTE.NAMES, label: 'Имена Аллаха' },
]

/** The bar at the bottom of a phone or a tablet. */
export const tabItems = [
  { path: ROUTE.NAMES, Icon: NamesIcon, label: 'Имена' },
  { path: ROUTE.LISTEN, Icon: Headphones, label: 'Слушать' },
  { path: ROUTE.PRAYER, Icon: Clock, label: 'Молитва' },
  { path: ROUTE.READER, Icon: BookOpen, label: 'Чтение' },
  { path: ROUTE.MORE, Icon: Menu, label: 'Ещё' },
]

/** These pages are opened from "More", so its tab stays lit on them. */
const MORE_PAGES: string[] = [ROUTE.SEARCH, ROUTE.SETTINGS].map(path => `/${path}`)

export const isReadingPath = (pathname: string) => /^\/\d+\/?$/.test(pathname)

// The prayer times are the home page.
export const hrefFor = (path: string) => path === ROUTE.PRAYER ? ROUTE.HOME : `/${path}`

export const isSelected = (path: string, pathname: string) =>
  pathname === hrefFor(path) || pathname === `/${path}` ||
  (path === ROUTE.READER && (isReadingPath(pathname) || pathname === `/${ROUTE.BOOKMARK}`)) ||
  (path === ROUTE.MORE && MORE_PAGES.includes(pathname))
