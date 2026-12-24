import { ConfigProvider } from 'antd'
import { PrayerTimes } from 'entities'
import { LocationSetting } from 'entities/LocationSetting/ui/LocationSetting/LocationSetting'
import { PrayerDesk } from 'entities/PrayerTimes/ui/PrayerDesk/PrayerDesk'
import { useMediaQuery } from 'shared/hooks/useMediaQuery'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import palette from 'entities/PrayerTimes/ui/PrayerSky/PrayerPalette.module.scss'
import styles from './PrayerTimePage.module.scss'

const darkTokens = {
  colorPrimary: '#ff9c41',
  colorTextLightSolid: '#20130b',
  colorBgElevated: '#1b1c21',
  colorBgContainer: '#202126',
}

export const PrayerTimePage = () => {
  const isDesk = useMediaQuery('(min-width: 1024px)')

  return (
    <ConfigProvider theme={useAntdTheme(darkTokens)}>
      <main className={isDesk ? undefined : `${styles.container} ${palette.palette}`} data-prayer-page data-prayer-scene={isDesk || undefined}>
        <LocationSetting bare>
          {(onEditLocation, status) => isDesk
            ? <PrayerDesk onEditLocation={onEditLocation} status={status} />
            : <PrayerTimes onEditLocation={onEditLocation} status={status} />}
        </LocationSetting>
      </main>
    </ConfigProvider>
  )
}
