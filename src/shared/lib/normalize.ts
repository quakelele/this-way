/** For a search that does not care about case and diacritics. */
export const normalize = (text: string) => text.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase().trim()
