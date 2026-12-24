import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export interface Language {
  selectedLanguage: string
  localLanguage: string
  translationLanguage: number
  isTajweedEnabled: boolean
  isVisibleTrans?: boolean
  /** The translation of the Quran last read with each language of the site. */
  translations?: Record<string, number>
}

/** Kuliev and Musayev. */
const TRANSLATIONS: Record<string, number> = { ru: 45, az: 75 }

interface LanguageState {
  lang: Language
}

const savedLang = localStorage.getItem('language')

const initialLang: Language = savedLang
  ? JSON.parse(savedLang)
  : {
      selectedLanguage: 'Русский',
      localLanguage: 'ru',
      translationLanguage: 45,
      isTajweedEnabled: false,
    }

const initialState: LanguageState = {
  lang: initialLang,
}

const languageSlice = createSlice({
  name: 'language',
  initialState,
  reducers: {
    setLanguage: (state, action: PayloadAction<Partial<Language>>) => {
      state.lang = { ...state.lang, ...action.payload }
      localStorage.setItem('language', JSON.stringify(state.lang))
    },
    setLanguageFromHeader: (state, action: PayloadAction<string>) => {
      const { localLanguage, translationLanguage } = state.lang
      if (action.payload === localLanguage) return
      // The translation of the Quran changes too, and the one chosen by hand comes back with its language.
      const translations = { ...state.lang.translations, [localLanguage]: translationLanguage }
      state.lang = {
        ...state.lang,
        localLanguage: action.payload,
        translationLanguage: translations[action.payload] ?? TRANSLATIONS[action.payload] ?? translationLanguage,
        translations,
      }
      localStorage.setItem('language', JSON.stringify(state.lang))
    },
  },
})

export const { setLanguage, setLanguageFromHeader } = languageSlice.actions
export default languageSlice.reducer
