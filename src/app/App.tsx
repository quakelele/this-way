import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { ConfigProvider, Layout } from 'antd'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { Header } from 'widgets'
import { Navigation } from 'features/Navigation/ui/Navigation/Navigation'
import type { RootState } from './store/store'
import { QuranPlayerProvider } from 'features/QuranPlayer/ui/QuranPlayerProvider'
import { QuranPlayer } from 'features/QuranPlayer/ui/QuranPlayer'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import styles from './styles/App.module.scss'

const App = () => {
  const locale = useSelector((state: RootState) => state.language.lang.localLanguage)
  const mode = useSelector((state: RootState) => state.theme.mode)
  const antdTheme = useAntdTheme()

  useEffect(() => {
    document.documentElement.lang = locale === 'az' ? 'az' : 'ru'
  }, [locale])

  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

  return (
    <ConfigProvider theme={antdTheme}>
      <QuranPlayerProvider>
        <Layout className={styles.app}>
          <Header />
          <Outlet />
          <Navigation />
          <QuranPlayer />
          <ScrollRestoration />
        </Layout>
      </QuranPlayerProvider>
    </ConfigProvider>
  )
}

export default App
