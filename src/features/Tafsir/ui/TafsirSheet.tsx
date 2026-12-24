import { ConfigProvider, Drawer } from 'antd'
import { Bookmark, Check, Copy, Share2, X } from 'lucide-react'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useTafsir } from '../hooks/useTafsir'
import { useTafsirBookmarks } from '../hooks/useTafsirBookmarks'
import type { AyahTools } from '../model/types'
import { ListenIcon } from './ListenIcon'
import { TafsirText } from './TafsirText'
import styles from './TafsirSheet.module.scss'

interface TafsirProps {
  verseKey: string
  /** The ayah itself, to have it in sight above its explanation. */
  translation?: string
  /** Given where the ayah has no buttons of its own: then the bookmark is of the ayah, not of the tafsir. */
  ayah?: AyahTools
  /** The tafsir is only in Russian, so with another translation the sheet has the ayah alone. */
  explained?: boolean
}

interface TafsirSheetProps extends TafsirProps {
  open: boolean
  onClose: () => void
}

const SOURCE = 'Тафсир ас-Саади'

const Tafsir = ({ verseKey, translation, ayah, explained, onClose }: TafsirProps & Pick<TafsirSheetProps, 'onClose'>) => {
  const { t } = useTranslation()
  const { style } = useTextSize()
  const tafsir = useTafsir(verseKey, translation, explained)
  const { bookmarks, toggleBookmark } = useTafsirBookmarks()
  const saved = ayah ? ayah.bookmarked : bookmarks.includes(verseKey)

  return (
    <div className={styles.tafsir} style={style} data-short={!explained || undefined}>
      <div className={styles.text}>
        {translation && <blockquote className={styles.ayah}>{translation}</blockquote>}
        {ayah && (
          <button type="button" className={styles.listen} disabled={ayah.loading} aria-busy={ayah.loading} onClick={ayah.onPlay}>
            <ListenIcon {...ayah} /> {t(ayah.playing ? 'Пауза' : 'Слушать')}
          </button>
        )}
        {explained && <TafsirText {...tafsir} />}
        {/* The text is long: no need to reach for the top of the sheet after reading it. */}
        {explained && (
          <button type="button" className={styles.close} aria-label={t('Закрыть')} title={t('Закрыть')} onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className={styles.actions}>
        <button type="button" disabled={!tafsir.ready} onClick={tafsir.copy}>
          {tafsir.copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          <span aria-live="polite">{t(tafsir.copyLabel)}</span>
        </button>
        <button type="button" aria-pressed={saved} onClick={() => ayah ? ayah.onBookmark() : toggleBookmark(verseKey)}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          {t(saved ? 'В закладках' : 'В закладки')}
        </button>
        {tafsir.share && (
          <button type="button" disabled={!tafsir.ready} onClick={tafsir.share}>
            <Share2 size={18} aria-hidden="true" />
            {t('Поделиться')}
          </button>
        )}
      </div>
    </div>
  )
}

export const TafsirSheet = ({ open, onClose, explained = true, ...tafsir }: TafsirSheetProps) => {
  useBackToClose(open, onClose)
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  return (
    <ConfigProvider theme={antdTheme}>
      <Drawer title={`${t(explained ? SOURCE : 'Аят')} · ${tafsir.verseKey}`} placement="bottom" height="auto"
        rootClassName={styles.sheet} styles={{ body: { padding: 0 } }} open={open} onClose={onClose} destroyOnHidden>
        <Tafsir {...tafsir} explained={explained} onClose={onClose} />
      </Drawer>
    </ConfigProvider>
  )
}
