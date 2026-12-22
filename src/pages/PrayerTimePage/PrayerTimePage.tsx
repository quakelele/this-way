import { ConfigProvider } from 'antd'
import { PrayerTimes } from 'entities'
import { LocationSetting } from 'entities/LocationSetting/ui/LocationSetting/LocationSetting'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import styles from './PrayerTimePage.module.scss'

const darkTokens = {
  colorPrimary: '#ff9c41',
  colorTextLightSolid: '#20130b',
  colorBgElevated: '#1b1c21',
  colorBgContainer: '#202126',
}

export const PrayerTimePage = () => (
  <ConfigProvider theme={useAntdTheme(darkTokens)}>
    <main className={styles.container} data-prayer-page>
      <LocationSetting>
        {onEditLocation => <PrayerTimes onEditLocation={onEditLocation} />}
      </LocationSetting>
    </main>
  </ConfigProvider>
)
