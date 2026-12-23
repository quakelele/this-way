import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import styles from './StickySearch.module.scss'

interface StickySearchProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Buttons in the same row. */
  children?: ReactNode
}

/** On phones and tablets it stays at the top of the screen while the list under it scrolls. */
export const StickySearch = ({ label, value, onChange, children }: StickySearchProps) => (
  <div className={styles.bar}>
    <label className={styles.search}>
      <Search size={19} aria-hidden="true" />
      <input type="search" value={value} onChange={event => onChange(event.target.value)}
        aria-label={label} placeholder={label} />
    </label>
    {children}
  </div>
)
