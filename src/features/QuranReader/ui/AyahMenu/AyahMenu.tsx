import { useEffect } from 'react'
import { ConfigProvider, Drawer, Dropdown } from 'antd'
import { Bookmark, BookOpen, Check, Copy } from 'lucide-react'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useCopy } from 'shared/hooks/useCopy'
import { useTranslation } from 'shared/hooks/useTranslation'
import type { HoldPoint } from '../../hooks/useHold'
import styles from './AyahMenu.module.scss'

interface AyahMenuProps {
  open: boolean
  title: string
  /** Where the ayah was held. */
  point: HoldPoint
  bookmarked: boolean
  onBookmark: () => void
  /** Missing where there is no tafsir in the language of the translation. */
  onTafsir?: () => void
  textToCopy: string
  onClose: () => void
}

/** What can be done with an ayah: a sheet for a finger, a menu at the pointer for a mouse. */
export const AyahMenu = ({ open, title, point, bookmarked, onBookmark, onTafsir, textToCopy, onClose }: AyahMenuProps) => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const { copy, copied, label } = useCopy()
  useBackToClose(open, onClose)

  // Stays for a moment to say that the text is copied.
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(onClose, 900)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copied])

  const items = [
    {
      key: 'bookmark', label: t(bookmarked ? 'Убрать из закладок' : 'Добавить в закладки'),
      icon: <Bookmark size={20} fill={bookmarked ? 'currentColor' : 'none'} aria-hidden="true" />,
      onClick: () => { onBookmark(); onClose() },
    },
    ...onTafsir ? [{
      key: 'tafsir', label: t('Открыть тафсир'), icon: <BookOpen size={20} aria-hidden="true" />,
      onClick: () => { onClose(); onTafsir() },
    }] : [],
    {
      key: 'copy', label: t(label === 'Копировать' ? 'Копировать текст аята' : label),
      icon: copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />,
      onClick: () => void copy(textToCopy),
    },
  ]

  return (
    <ConfigProvider theme={antdTheme}>
      {point.isTouch ? (
        <Drawer title={title} placement="bottom" height="auto" rootClassName={styles.sheet} styles={{ body: { padding: 0 } }}
          open={open} onClose={onClose} destroyOnHidden>
          <div className={styles.items}>
            {items.map(item => (
              <button key={item.key} type="button" onClick={item.onClick}>{item.icon} <span aria-live="polite">{item.label}</span></button>
            ))}
          </div>
        </Drawer>
      ) : (
        <Dropdown key={`${point.x} ${point.y}`} open={open} trigger={['click']} autoFocus overlayClassName={styles.menu}
          menu={{ items }}
          // A press on an item is not a reason to close: copying has something to tell.
          onOpenChange={(next, { source }) => { if (!next && source === 'trigger') onClose() }}>
          <span className={styles.point} style={{ left: point.x, top: point.y }} />
        </Dropdown>
      )}
    </ConfigProvider>
  )
}
