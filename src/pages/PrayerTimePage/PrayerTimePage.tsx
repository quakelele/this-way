import { ConfigProvider, theme } from 'antd'
import type { ThemeConfig } from 'antd'
import { PrayerTimes } from 'entities'
import { LocationSetting } from 'entities/LocationSetting/ui/LocationSetting/LocationSetting'
import styles from './PrayerTimePage.module.scss'

const prayerTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#ff9c41',
    colorTextLightSolid: '#20130b',
    colorBgElevated: '#1b1c21',
    colorBgContainer: '#202126',
  },
}

export const PrayerTimePage = () => (
  <ConfigProvider theme={prayerTheme}>
    <main className={styles.container} data-prayer-page>
      <LocationSetting>
        {onEditLocation => <PrayerTimes onEditLocation={onEditLocation} />}
      </LocationSetting>
    </main>
  </ConfigProvider>
)
