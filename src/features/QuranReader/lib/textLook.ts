/** How the text of the translation is laid out. The first value of a list is not always the default: see DEFAULT_LOOK. */
export const LAYOUTS = [
  { value: 'list', label: 'Список' },
  { value: 'cards', label: 'Карточки' },
  { value: 'book', label: 'Книга' },
] as const

export const DENSITIES = [
  { value: 'tight', label: 'Узкое' },
  { value: 'normal', label: 'Среднее' },
  { value: 'loose', label: 'Широкое' },
] as const

export const ALIGNS = [
  { value: 'left', label: 'По левому краю' },
  { value: 'justify', label: 'По ширине' },
] as const

export interface TextLook {
  layout: typeof LAYOUTS[number]['value']
  density: typeof DENSITIES[number]['value']
  align: typeof ALIGNS[number]['value']
  /** The choice of the reader. Justified text is hyphenated whatever it is. */
  hyphens: boolean
}

export const DEFAULT_LOOK: TextLook = { layout: 'list', density: 'normal', align: 'left', hyphens: true }

const known = <T extends string>(options: readonly { value: T }[], value: unknown, fallback: T) =>
  options.find(option => option.value === value)?.value ?? fallback

/** The stored value may be of another version of the site. */
export const textLookOf = (stored: Partial<TextLook> | null): TextLook => ({
  layout: known(LAYOUTS, stored?.layout, DEFAULT_LOOK.layout),
  density: known(DENSITIES, stored?.density, DEFAULT_LOOK.density),
  align: known(ALIGNS, stored?.align, DEFAULT_LOOK.align),
  hyphens: typeof stored?.hyphens === 'boolean' ? stored.hyphens : DEFAULT_LOOK.hyphens,
})

/** Without hyphens justified lines have holes between the words. */
export const isHyphenated = (look: TextLook) => look.hyphens || look.align === 'justify'

/** The styles in AyahFlow.module.scss read these. */
export const lookAttributes = (look: TextLook) => ({
  'data-layout': look.layout,
  'data-density': look.density,
  'data-align': look.align,
  'data-hyphens': isHyphenated(look) ? 'on' : 'off',
})
