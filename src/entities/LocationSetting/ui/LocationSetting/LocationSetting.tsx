import { EnvironmentOutlined } from '@ant-design/icons'
import { Alert, Button, Drawer, Form, Input, Select, Space } from 'antd'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Navigation } from 'lucide-react'
import styles from './LocationSetting.module.scss'
import { SettingItem } from 'features/Settings/ui/SettingItem/SettingItem'
import { usePlace } from 'entities/LocationSetting/hooks/usePlace'
import { methods, recommendedMethod } from 'entities/LocationSetting/lib/methods'
import { UNKNOWN_CITY } from 'entities/LocationSetting/lib/places'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'

interface LocationSettingProps {
  children?: (openSettings: () => void, status: string | null) => ReactNode
  /** Only the window: the page shows the place by itself. */
  bare?: boolean
}

export const LocationSetting = ({ children, bare }: LocationSettingProps) => {
  const {
    location, loading, busy, error, places, searchCity, autoDetect, selectPlace, changeCalculation, clearSearch,
  } = usePlace()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  useBackToClose(open, () => setOpen(false))
  const [city, setCity] = useState('')
  // Only a method picked in this window; until then the current one is shown.
  const [picked, setPicked] = useState<number>()
  const method = picked ?? location?.method ?? recommendedMethod()
  const [pickedAsr, setPickedAsr] = useState<boolean>()
  const hanafiAsr = pickedAsr ?? !!location?.hanafiAsr
  const isNamed = !!location && !location.isGuess && location.city !== UNKNOWN_CITY
  const cityLabel = location && (isNamed ? location.city : t(location.city))
  // With a saved place a failed check in the background is no trouble for the user.
  const showError = error && !open && (!location?.verifiedAt || location.isGuess)

  const openSettings = () => {
    setCity(isNamed ? location.city : '')
    setPicked(undefined)
    setPickedAsr(undefined)
    clearSearch()
    setOpen(true)
  }

  return (
    <>
      {children?.(openSettings, loading ? t('Определение...') : showError ? t(error) : null)}
      {!bare && <SettingItem
        icon={EnvironmentOutlined}
        title={t('Текущее местоположение')}
        description={
          <span aria-live="polite">
            {location && (
              <em className={location.isAuto ? styles.auto : styles.manual}>
                {cityLabel}{location.verifiedAt ? ` · ${location.timezone}` : ''}{' '}
                {location.isGuess ? t('(примерно, по часовому поясу)') : location.isAuto
                  ? t(error && !open ? '(сохранено ранее)' : '(определено авто.)')
                  : t('(выбрано вручную)')}
              </em>
            )}
            {loading && <span className={styles.status}>{t('Определение...')}</span>}
            {showError && <span className={styles.status} role="alert">{t(error)}</span>}
            {!location && !loading && !error && <em>{t('Нет данных')}</em>}
          </span>
        }>
        <Button
          onClick={openSettings}
          className={styles.submitButton}
          icon={children ? <Navigation size={15} aria-hidden="true" /> : undefined}>
          {t('Изменить')}
        </Button>
      </SettingItem>}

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
                disabled={busy}
                onChange={event => {
                  setCity(event.target.value)
                  clearSearch()
                }}
                placeholder={t('Введите город')}
              />
            </Form.Item>

            <div className={children ? styles.drawerActions : `${styles.drawerActions} ${styles.defaultActions}`}>
              <Button
                disabled={busy}
                loading={loading && !busy}
                onClick={async () => {
                  if (await autoDetect(picked)) setOpen(false)
                }}
                block>
                {t('Определить автоматически')}
              </Button>
              <Button htmlType="submit" type="primary" loading={busy} block>
                {t('Найти город')}
              </Button>
            </div>

            {error && <Alert type="error" showIcon message={t(error)} />}

            {places.length > 0 && (
              <Space direction="vertical">
                {places.map((place, index) => (
                  <Button
                    key={`${place.lat},${place.lng},${index}`}
                    disabled={busy}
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
              <Select id="prayer-method" options={methods} value={method} onChange={setPicked} disabled={busy} />
            </Form.Item>
            <Form.Item label={t('Начало асра')} htmlFor="prayer-asr">
              <Select id="prayer-asr" value={hanafiAsr} onChange={setPickedAsr} disabled={busy} options={[
                { value: false, label: t('Обычное (большинство мазхабов)') },
                { value: true, label: t('Позднее (ханафитский мазхаб)') },
              ]} />
            </Form.Item>
            <Button
              disabled={!location || busy || (method === location.method && hanafiAsr === location.hanafiAsr)}
              onClick={() => {
                changeCalculation(method, hanafiAsr)
                setOpen(false)
              }}>
              {t('Применить')}
            </Button>
            {/* The rules of the map service ask for it. */}
            <a className={styles.credit} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              {t('Данные о городах')}: © OpenStreetMap
            </a>
          </Form>
        </div>
      </Drawer>
    </>
  )
}
