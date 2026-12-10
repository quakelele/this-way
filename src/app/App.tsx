import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Layout } from 'antd'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { Header } from 'widgets'
import type { RootState } from './store/store'
import { QuranPlayerProvider } from 'features/QuranPlayer/ui/QuranPlayerProvider'
import { QuranPlayer } from 'features/QuranPlayer/ui/QuranPlayer'
import styles from './styles/App.module.scss'

const App = () => {
  const locale = useSelector((state: RootState) => state.language.lang.localLanguage)

  useEffect(() => {
    document.documentElement.lang = locale === 'az' ? 'az' : 'ru'
  }, [locale])
  return (
    <QuranPlayerProvider>
      <Layout className={styles.app}>
        <Header />
        <Outlet />
        <QuranPlayer />
        <ScrollRestoration />
      </Layout>
    </QuranPlayerProvider>
  )
}

export default App
