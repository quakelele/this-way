export const LANGUAGES = { ru: 'Русский', az: 'Azərbaycan' }

export const otherLanguage = (language: string): keyof typeof LANGUAGES => language === 'ru' ? 'az' : 'ru'
