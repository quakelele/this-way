import { useState } from 'react'
import { Popover, Switch } from 'antd'
import { Play, Settings, Settings2, Square } from 'lucide-react'
import type { useSceneChoice } from 'entities/PrayerTimes/hooks/useSceneChoice'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './SceneSettings.module.scss'

interface SceneSettingsProps {
  choice: ReturnType<typeof useSceneChoice>
  className?: string
}

/** The gear on the picture of the mosque. */
export const SceneSettings = ({ choice, className }: SceneSettingsProps) => {
  const { t } = useTranslation()
  const { live, setLive, people, setPeople, show, toggleShow, isPhone } = choice
  const [open, setOpen] = useState(false)
  useBackToClose(open, () => setOpen(false))
  const showName = t(show === null ? 'Показать молитву' : 'Остановить показ')

  return (
    <Popover trigger="click" open={open} onOpenChange={setOpen} placement={isPhone ? 'bottomRight' : 'bottomLeft'}
      arrow={false} overlayClassName={styles.window} content={
        <div className={styles.options}>
          <label className={styles.row}>
            <span>{t('Живая мечеть 3D')}<small>{t(isPhone ? 'Быстрее садится батарея' : 'Выключите, если компьютер тормозит')}</small></span>
            <Switch checked={live} onChange={setLive} />
          </label>
          {live && (
            <label className={styles.row}>
              <span>{t('Люди на площади')}<small>{t('Собираются ко времени молитвы')}</small></span>
              <Switch checked={people} onChange={setPeople} />
            </label>
          )}
          <div className={styles.row}>
            <span>{showName}<small>{t('Около 3 минут')}</small></span>
            <button type="button" className={styles.play} aria-label={showName} onClick={() => { toggleShow(); setOpen(false) }}>
              {show === null ? <Play size={18} fill="currentColor" aria-hidden="true" /> : <Square size={16} fill="currentColor" aria-hidden="true" />}
            </button>
          </div>
        </div>
      }>
      <button type="button" className={className} aria-label={t('Настройки')} title={t('Настройки')}>
        {isPhone ? <Settings2 size={20} aria-hidden="true" /> : <Settings size={18} aria-hidden="true" />}
      </button>
    </Popover>
  )
}
