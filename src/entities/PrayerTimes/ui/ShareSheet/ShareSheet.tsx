import { useEffect, useState } from 'react'
import { Drawer, Spin } from 'antd'
import { Download, MessageCircle, Send, Share2 } from 'lucide-react'
import { canSend, drawTimetable, pictureFile, savePicture, sendPicture, textOf } from 'entities/PrayerTimes/utils/timetable'
import type { Timetable } from 'entities/PrayerTimes/utils/timetable'
import { useTranslation } from 'shared/hooks/useTranslation'
import styles from './ShareSheet.module.scss'

interface ShareSheetProps {
  /** What to share; null closes the window. */
  item: { table: Timetable; name: string } | null
  onClose: () => void
}

const SITE = 'https://this-way.vercel.app'

/** Where to send the times. The messengers take a text by a link, and the picture goes through the menu of the phone. */
export const ShareSheet = ({ item, onClose }: ShareSheetProps) => {
  const { t } = useTranslation()
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!item) return
    let gone = false
    let url = ''
    setFailed(false)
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

  const text = item ? textOf(item.table) : ''
  const links = [
    { name: 'WhatsApp', icon: MessageCircle, color: '#1f8f4d', href: `https://wa.me/?text=${encodeURIComponent(`${text}\n\n${SITE}`)}` },
    { name: 'Telegram', icon: Send, color: '#2179b0', href: `https://t.me/share/url?url=${encodeURIComponent(SITE)}&text=${encodeURIComponent(text)}` },
  ]

  return (
    <Drawer open={!!item} onClose={onClose} placement="bottom" height="auto" title={t('Поделиться')} classNames={{ body: styles.body }}>
      <div className={styles.picture}>
        {picture ? <img src={picture.url} alt={item?.table.title} /> : !failed && <Spin />}
      </div>
      {failed && <p className={styles.failed} role="alert">{t('Не удалось поделиться')}</p>}
      <div className={styles.ways}>
        {links.map(({ name, icon: Icon, color, href }) => (
          <a key={name} href={href} target="_blank" rel="noreferrer">
            <i style={{ background: color }}><Icon size={22} aria-hidden="true" /></i>{name}
          </a>
        ))}
        {picture && canSend(picture.file) && (
          <button type="button" onClick={() => { setFailed(false); sendPicture(picture.file).catch(() => setFailed(true)) }}>
            <i><Share2 size={22} aria-hidden="true" /></i>{t('Картинкой')}
          </button>
        )}
        <button type="button" disabled={!picture} onClick={() => picture && savePicture(picture.file, picture.url)}>
          <i><Download size={22} aria-hidden="true" /></i>{t('Сохранить')}
        </button>
      </div>
    </Drawer>
  )
}
