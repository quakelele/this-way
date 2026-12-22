import { EnvironmentOutlined } from '@ant-design/icons'
import { Alert, Button, Drawer, Form, Input, Select, Space } from 'antd'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Navigation } from 'lucide-react'
import styles from './LocationSetting.module.scss'
import { SettingItem } from 'features/Settings/ui/SettingItem/SettingItem'
import { useLocationWithSearch } from 'entities/LocationSetting/hooks/useLocationWithSearch'
import { methods, recommendedMethod } from 'entities/LocationSetting/lib/methods'
import { useTranslation } from 'shared/hooks/useTranslation'

interface LocationSettingProps {
  children?: (openSettings: () => void) => ReactNode
}

export const LocationSetting = ({ children }: LocationSettingProps) => {
  const {
    location, loading, error, places, searchCity, autoDetect, selectPlace, changeMethod, clearSearch,
  } = useLocationWithSearch()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [city, setCity] = useState('')
  // Only a method picked in this window; until then the current one is shown.
  const [picked, setPicked] = useState<number>()
  const method = picked ?? location?.method ?? recommendedMethod()
  const cityLabel = location?.city === 'Ваше местоположение' ? t(location.city) : location?.city

  const openSettings = () => {
    setCity(location?.city === 'Ваше местоположение' ? '' : location?.city ?? '')
    setPicked(undefined)
    clearSearch()
    setOpen(true)
  }

  return (
    <>
      {children?.(openSettings)}
      <SettingItem
        icon={EnvironmentOutlined}
        title={t('Текущее местоположение')}
        description={
          <span aria-live="polite">
            {location && (
              <em className={location.isAuto ? styles.auto : styles.manual}>
                {cityLabel}{location.verifiedAt ? ` · ${location.timezone}` : ''}{' '}
                {location.isAuto
                  ? t(error && !open ? '(сохранено ранее)' : '(определено авто.)')
                  : t('(выбрано вручную)')}
              </em>
            )}
            {loading && <span className={styles.status}>{t('Определение...')}</span>}
            {error && !open && <span className={styles.status} role="alert">{t(error)}</span>}
            {!location && !loading && !error && <em>{t('Нет данных')}</em>}
          </span>
        }>
        <Button
          onClick={openSettings}
          className={styles.submitButton}
          icon={children ? <Navigation size={15} aria-hidden="true" /> : undefined}>
          {t('Изменить')}
        </Button>
      </SettingItem>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t('Изменить местоположение')}
        placement="bottom"
        height="auto"
        style={{ paddingBottom: 24 }}>
        <div className={styles.drawerInner}>
          <Form layout="vertical" onFinish={() => searchCity(city)} className={styles.form}>
            <Form.Item label={t('Введите название вашего города:')} htmlFor="prayer-city">
              <Input
                id="prayer-city"
                value={city}
                disabled={loading}
                onChange={event => {
                  setCity(event.target.value)
                  clearSearch()
                }}
                placeholder={t('Введите город')}
              />
            </Form.Item>

            <div className={children ? styles.drawerActions : `${styles.drawerActions} ${styles.defaultActions}`}>
              <Button
                disabled={loading}
                onClick={async () => {
                  if (await autoDetect(picked)) setOpen(false)
                }}
                block>
                {t('Определить автоматически')}
              </Button>
              <Button htmlType="submit" type="primary" loading={loading} block>
                {t('Найти город')}
              </Button>
            </div>

            {error && <Alert type="error" showIcon message={t(error)} />}

            {places.length > 0 && (
              <Space direction="vertical">
                {places.map((place, index) => (
                  <Button
                    key={`${place.lat},${place.lng},${index}`}
                    disabled={loading}
                    style={{ height: 'auto', whiteSpace: 'normal', textAlign: 'start' }}
                    onClick={async () => {
                      if (await selectPlace(place, picked)) setOpen(false)
                    }}>
                    {place.label}
                  </Button>
                ))}
              </Space>
            )}

            <Form.Item label={t('Метод расчёта')} htmlFor="prayer-method">
              <Select id="prayer-method" options={methods} value={method} onChange={setPicked} disabled={loading} />
            </Form.Item>
            <Button
              disabled={!location || loading || method === location.method}
              onClick={() => {
                changeMethod(method)
                setOpen(false)
              }}>
              {t('Применить метод')}
            </Button>
          </Form>
        </div>
      </Drawer>
    </>
  )
}
