import { ConfigProvider, Drawer } from 'antd'
import { Bookmark, Check, Copy, Share2, X } from 'lucide-react'
import { useGetTafsirQuery } from 'features/QuranReader/api/quranApi'
import { surahOptions } from 'features/QuranReader/constants/surahs'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useCopy } from 'shared/hooks/useCopy'
import { useTranslation } from 'shared/hooks/useTranslation'
import { useTafsirBookmarks } from '../hooks/useTafsirBookmarks'
import { splitParagraphs } from '../lib/splitParagraphs'
import styles from './TafsirSheet.module.scss'

interface TafsirProps {
  verseKey: string
  /** The ayah itself, to have it in sight above its explanation. */
  translation?: string
}

interface TafsirSheetProps extends TafsirProps {
  open: boolean
  onClose: () => void
}

const SOURCE = 'Тафсир ас-Саади'
const AUTHOR = 'Абдуррахман ас-Саади'

const Tafsir = ({ verseKey, translation, onClose }: TafsirProps & Pick<TafsirSheetProps, 'onClose'>) => {
  const { t } = useTranslation()
  const { style } = useTextSize()
  const { currentData, isError, isFetching, refetch } = useGetTafsirQuery(verseKey)
  const { bookmarks, toggleBookmark } = useTafsirBookmarks()
  const { copy, copied, label } = useCopy()
  const saved = bookmarks.includes(verseKey)
  const verses = currentData?.verseKeys ?? []
  const range = verses.length > 1 ? `${verses[0]}–${verses[verses.length - 1].split(':')[1]}` : null
  const paragraphs = currentData ? splitParagraphs(currentData.text) : []

  // Whoever gets the text sees which ayah it is about and whose words these are. It is all in Russian, like the tafsir.
  const [chapter, verse] = verseKey.split(':').map(Number)
  const title = `Сура ${chapter} «${surahOptions[chapter - 1]?.label.russian}», аят ${verse}`
  const message = [
    title,
    translation && `«${translation}»`,
    `Толкование: ${AUTHOR}${range ? ` (общее для аятов ${range})` : ''}`,
    ...paragraphs,
  ].filter(Boolean).join('\n\n')

  const share = async () => {
    try {
      // Without a link: WhatsApp sends only the link when it gets both.
      await navigator.share({ title, text: message })
    } catch {
      // The reader closed the list of apps.
    }
  }

  return (
    <div className={styles.tafsir} style={style}>
      <div className={styles.text}>
        {translation && <blockquote className={styles.ayah}>{translation}</blockquote>}
        {isError && !isFetching ? (
          <div role="alert">
            <p>{t('Не удалось загрузить толкование')}</p>
            <button type="button" className={styles.retry} onClick={() => void refetch()}>{t('Повторить')}</button>
          </div>
        ) : !currentData ? (
          <p role="status">{t('Загрузка')}…</p>
        ) : (
          <div lang="ru">
            {range && <p className={styles.group}>{t('Общее толкование аятов')} {range}</p>}
            {paragraphs.length
              ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
              : <p>{t('К этому аяту толкования нет')}</p>}
          </div>
        )}
        {/* The text is long: no need to reach for the top of the sheet after reading it. */}
        <button type="button" className={styles.close} aria-label={t('Закрыть')} title={t('Закрыть')} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.actions}>
        <button type="button" disabled={!paragraphs.length} onClick={() => void copy(message)}>
          {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          <span aria-live="polite">{t(label)}</span>
        </button>
        <button type="button" aria-pressed={saved} onClick={() => toggleBookmark(verseKey)}>
          <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          {t(saved ? 'В закладках' : 'В закладки')}
        </button>
        {/* Some computer browsers cannot share. */}
        {'share' in navigator && (
          <button type="button" disabled={!paragraphs.length} onClick={() => void share()}>
            <Share2 size={18} aria-hidden="true" />
            {t('Поделиться')}
          </button>
        )}
      </div>
    </div>
  )
}

export const TafsirSheet = ({ open, onClose, ...tafsir }: TafsirSheetProps) => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  return (
    <ConfigProvider theme={antdTheme}>
      <Drawer title={`${t(SOURCE)} · ${tafsir.verseKey}`} placement="bottom" height="auto"
        rootClassName={styles.sheet} styles={{ body: { padding: 0 } }} open={open} onClose={onClose} destroyOnHidden>
        <Tafsir {...tafsir} onClose={onClose} />
      </Drawer>
    </ConfigProvider>
  )
}
