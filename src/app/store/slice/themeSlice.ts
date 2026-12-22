import { createSlice } from '@reduxjs/toolkit'

export type ThemeMode = 'dark' | 'light'

// index.html reads the same key before the first paint.
const THEME_STORAGE_KEY = 'theme'

const initialState: { mode: ThemeMode } = {
  mode: localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light',
}

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.mode = state.mode === 'dark' ? 'light' : 'dark'
      localStorage.setItem(THEME_STORAGE_KEY, state.mode)
    },
  },
})

export const { toggleTheme } = themeSlice.actions
export default themeSlice.reducer
