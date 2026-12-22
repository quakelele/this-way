import {
  Headphones,
  Search,
  Book,
  Clock2,
  Sparkles,
} from 'lucide-react'

import { ROUTE } from 'shared/lib/constants'


export const navItems = [
  { path: ROUTE.READER, icon: <Book size={22} />, label: 'Чтение' },
  { path: ROUTE.SEARCH, icon: <Search size={22} />, label: 'Поиск' },
  { path: ROUTE.PRAYER, icon: <Clock2 size={22} />, label: 'Время молитвы' },
  { path: ROUTE.LISTEN, icon: <Headphones size={22} />, label: 'Слушать Коран' },
  { path: ROUTE.NAMES, icon: <Sparkles size={22} />, label: 'Имена Аллаха' },
]

