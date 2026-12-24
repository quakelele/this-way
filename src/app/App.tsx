import { useEffect, useLayoutEffect } from 'react'
import { useSelector } from 'react-redux'
import { ConfigProvider, Layout } from 'antd'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { Header } from 'widgets'
import { ExitDialog } from 'widgets/ExitDialog/ExitDialog'
import { PlaceProvider } from 'entities/LocationSetting/ui/PlaceProvider'
import { MotionConfig } from 'framer-motion'
import { Navigation } from 'features/Navigation/ui/Navigation/Navigation'
import type { RootState } from './store/store'
import { QuranPlayerProvider } from 'features/QuranPlayer/ui/QuranPlayerProvider'
import { QuranPlayer } from 'features/QuranPlayer/ui/QuranPlayer'
import { noteStep } from 'shared/lib/backGuard'
import { markStep } from 'shared/lib/historyTrail'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import styles from './styles/App.module.scss'

const App = () => {
  const locale = useSelector((state: RootState) => state.language.lang.localLanguage)
  const mode = useSelector((state: RootState) => state.theme.mode)
  const antdTheme = useAntdTheme()
  const { pathname, key } = useLocation()

  useLayoutEffect(() => {
    noteStep()
    markStep(pathname)
  }, [pathname, key])

  useEffect(() => {
    document.documentElement.lang = locale === 'az' ? 'az' : 'ru'
  }, [locale])

  useEffect(() => {
    document.documentElement.dataset.theme = mode
  }, [mode])

  return (
    <ConfigProvider theme={antdTheme}>
      <MotionConfig reducedMotion="user">
      <PlaceProvider>
      <QuranPlayerProvider>
        <Layout className={styles.app}>
          <Header />
          <Outlet />
          <Navigation />
          <QuranPlayer />
          <ExitDialog />
          <ScrollRestoration />
        </Layout>
      </QuranPlayerProvider>
      </PlaceProvider>
      </MotionConfig>
    </ConfigProvider>
  )
}

export default App
