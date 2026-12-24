import { useState } from 'react'
import { Input, Popover, Radio, Switch } from 'antd'
import { Play, Settings, Settings2, Square } from 'lucide-react'
import { WORD_LENGTH } from 'entities/PrayerTimes/hooks/useSceneChoice'
import type { SceneKind, useSceneChoice } from 'entities/PrayerTimes/hooks/useSceneChoice'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './SceneSettings.module.scss'

interface SceneSettingsProps {
  choice: ReturnType<typeof useSceneChoice>
  className?: string
}

const KINDS: { kind: SceneKind; name: string; about: string }[] = [
  { kind: 'light', name: 'Композиция', about: 'Фотогеничнее и легче для телефона' },
  { kind: 'full', name: '3D', about: 'Функциональнее: мечеть можно вращать, есть люди и показ молитвы. Батарея садится быстрее' },
  { kind: 'photo', name: 'Фото', about: 'Мечеть не движется' },
]

/** The gear on the picture of the mosque. */
export const SceneSettings = ({ choice, className }: SceneSettingsProps) => {
  const { t } = useTranslation()
  const { kind, setKind, word, setWord, hasWord, setHasWord, canTilt, tilt, setTilt, people, setPeople, show, toggleShow, isPhone } = choice
  const [open, setOpen] = useState(false)
  useBackToClose(open, () => setOpen(false))
  const showName = t(show === null ? 'Показать молитву' : 'Остановить показ')

  return (
    <Popover trigger="click" open={open} onOpenChange={setOpen} placement={isPhone ? 'bottomRight' : 'bottomLeft'}
      arrow={false} overlayClassName={styles.window} content={
        <div className={styles.options}>
          {KINDS.map(option => (
            <label key={option.kind} className={styles.row}>
              <span>{t(option.name)}<small>{t(option.about)}</small></span>
              <Radio name="mosque" checked={kind === option.kind} onChange={() => setKind(option.kind)} />
            </label>
          ))}
          {kind === 'light' && (
            <div className={styles.word}>
              <label className={styles.row}>
                <span>{t('Надпись из огней')}<small>{t('Горит между минаретами. Чем короче, тем крупнее')}</small></span>
                <Switch checked={hasWord} onChange={setHasWord} />
              </label>
              {hasWord && (
                <Input.TextArea value={word} maxLength={WORD_LENGTH} placeholder="SALAM" allowClear showCount autoSize={{ maxRows: 3 }}
                  aria-label={t('Надпись из огней')} onChange={event => setWord(event.target.value)} />
              )}
            </div>
          )}
          {kind === 'light' && isPhone && canTilt && (
            <label className={styles.row}>
              <span>{t('Наклон телефона')}<small>{t('Наклоняете телефон, и мечеть двигается')}</small></span>
              <Switch checked={tilt} onChange={value => void setTilt(value)} />
            </label>
          )}
          {kind === 'full' && (
            <label className={styles.row}>
              <span>{t('Люди на площади')}<small>{t('Собираются ко времени молитвы')}</small></span>
              <Switch checked={people} onChange={setPeople} />
            </label>
          )}
          {kind === 'full' && <div className={styles.row}>
            <span>{showName}<small>{t('Около 3 минут')}</small></span>
            <button type="button" className={styles.play} aria-label={showName} onClick={() => { toggleShow(); setOpen(false) }}>
              {show === null ? <Play size={18} fill="currentColor" aria-hidden="true" /> : <Square size={16} fill="currentColor" aria-hidden="true" />}
            </button>
          </div>}
        </div>
      }>
      <button type="button" className={className} aria-label={t('Настройки')} title={t('Настройки')}>
        {isPhone ? <Settings2 size={20} aria-hidden="true" /> : <Settings size={18} aria-hidden="true" />}
      </button>
    </Popover>
  )
}
