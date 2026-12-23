/** How the pages are told apart in the translation view. The first one is the default. */
export const PAGE_STYLES = [
  { value: 'frame', label: 'Рамка' },
  { value: 'medallions', label: 'Медальоны' },
  { value: 'braces', label: 'Скобки' },
] as const

export type PageStyle = typeof PAGE_STYLES[number]['value']

/** The stored value may be of an older version of the site. */
export const pageStyleOf = (value: string): PageStyle =>
  PAGE_STYLES.find(style => style.value === value)?.value ?? PAGE_STYLES[0].value
