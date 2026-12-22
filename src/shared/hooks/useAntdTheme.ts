import { theme } from 'antd'
import type { ThemeConfig } from 'antd'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'

type Tokens = ThemeConfig['token']

const lightTokens: Tokens = {
  colorPrimary: '#b4560a',
  colorText: '#2b241d',
  colorBgElevated: '#fffdf9',
  colorBgContainer: '#fffdf9',
  colorBorder: '#d9c8b1',
}

export function useAntdTheme(dark?: Tokens, light?: Tokens): ThemeConfig {
  const mode = useSelector((state: RootState) => state.theme.mode)
  return mode === 'light'
    ? { algorithm: theme.defaultAlgorithm, token: { ...lightTokens, ...light } }
    : { algorithm: theme.darkAlgorithm, token: dark }
}
