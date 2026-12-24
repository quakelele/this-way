import { useEffect, useState } from 'react'
import { Button, Drawer, Spin } from 'antd'
import { Check, Copy, Download, Share2 } from 'lucide-react'
import { canCopy, canSend, copyPicture, drawTimetable, pictureFile, savePicture, sendPicture } from 'entities/PrayerTimes/utils/timetable'
import type { Timetable } from 'entities/PrayerTimes/utils/timetable'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './ShareSheet.module.scss'

interface ShareSheetProps {
  /** What to share; null closes the window. */
  item: { table: Timetable; name: string } | null
  onClose: () => void
}

/** The times go only as a picture: through the menu of the system, copied on a computer, or saved. */
export const ShareSheet = ({ item, onClose }: ShareSheetProps) => {
  const { t } = useTranslation()
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState(false)
  useBackToClose(!!item, onClose)

  useEffect(() => {
    if (!item) return
    let gone = false
    let url = ''
    setFailed(false)
    setCopied(false)
    setPicture(null)
    // Ready beforehand: the menu of the phone opens only right after a touch.
    drawTimetable(item.table).then(blob => {
      if (gone) return
      url = URL.createObjectURL(blob)
      setPicture({ file: pictureFile(blob, item.name), url })
    }).catch(() => { if (!gone) setFailed(true) })
    return () => {
      gone = true
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    }
  }, [item])

  const canBeSent = !!picture && canSend(picture.file)
  const run = (action: Promise<void>) => {
    setFailed(false)
    return action.then(() => true, () => { setFailed(true); return false })
  }

  return (
    <Drawer open={!!item} onClose={onClose} placement="bottom" height="auto" title={t('Поделиться')} classNames={{ body: styles.body }}>
      <div className={styles.picture}>
        {picture ? <img src={picture.url} alt={item?.table.title} /> : !failed && <Spin />}
      </div>
      {failed && <p className={styles.failed} role="alert">{t('Не удалось поделиться')}</p>}
      <div className={styles.ways}>
        {canBeSent && (
          <Button type="primary" size="large" icon={<Share2 size={18} aria-hidden="true" />} onClick={() => void run(sendPicture(picture.file))}>
            {t('Отправить картинкой')}
          </Button>
        )}
        {canCopy() && (
          <Button size="large" disabled={!picture} icon={copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            onClick={async () => picture && setCopied(await run(copyPicture(picture.file)))}>
            <span aria-live="polite">{t(copied ? 'Скопировано' : 'Скопировать картинку')}</span>
          </Button>
        )}
        <Button size="large" disabled={!picture} icon={<Download size={18} aria-hidden="true" />}
          onClick={() => picture && savePicture(picture.file, picture.url)}>
          {t('Сохранить')}
        </Button>
      </div>
    </Drawer>
  )
}
