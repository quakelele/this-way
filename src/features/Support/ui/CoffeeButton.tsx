import { useState } from 'react'
import type { ReactNode } from 'react'
import { ConfigProvider, Drawer } from 'antd'
import { Check, Coffee, Copy, Send } from 'lucide-react'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useCopy } from 'shared/hooks/useCopy'
import { useBackToClose } from 'shared/hooks/useBackToClose'
import { useTranslation } from 'shared/hooks/useTranslation'
import { CARD_QR_LINK, CARD_QR_PATH } from '../lib/cardQr'
import styles from './CoffeeButton.module.scss'

const CARD = '4169 7388 8780 8248'
const TELEGRAM = 'https://t.me/Quakelele'

export const CoffeeButton = ({ className, children }: { className?: string; children?: ReactNode }) => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })
  const [open, setOpen] = useState(false)
  useBackToClose(open, () => setOpen(false))
  const [shown, setShown] = useState(false)
  const { copy, copied, label } = useCopy()
  const title = t('На латте разрабу))')

  return (
    <>
      <button type="button" className={className} aria-label={children ? undefined : title} title={children ? undefined : title} aria-haspopup="dialog"
        onClick={() => { setShown(false); setOpen(true) }}>
        {children ?? <Coffee size={19} aria-hidden="true" />}
      </button>
      <ConfigProvider theme={antdTheme}>
        <Drawer title={title} placement="bottom" height="auto" rootClassName={styles.sheet}
          open={open} onClose={() => setOpen(false)} destroyOnHidden>
          <div className={styles.coffee}>
            {/* Nobody can scan the screen of the phone in their own hand, so the code is a link too. */}
            <a className={styles.qr} href={CARD_QR_LINK} target="_blank" rel="noreferrer" aria-label={t('QR-код карты')}>
              <svg viewBox="-3 -3 43 43" shapeRendering="crispEdges" aria-hidden="true"><path d={CARD_QR_PATH} /></svg>
              <small>{t('QR-код карты')} · Birbank</small>
            </a>
            <div className={styles.card}>
              <small>{t(shown ? 'Номер карты' : 'Нажмите, чтобы показать номер')}</small>
              {shown ? <strong>{CARD}</strong> : (
                <button type="button" className={styles.spoiler} aria-label={t('Показать номер карты')} onClick={() => setShown(true)}>
                  <strong aria-hidden="true">{CARD.replace(/\d/g, '0')}</strong>
                </button>
              )}
            </div>
            {/* Banking apps take the number without spaces. */}
            <button type="button" onClick={() => void copy(CARD.replace(/ /g, ''))}>
              {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
              <span aria-live="polite">{t(label)}</span>
            </button>
            <a href={TELEGRAM} target="_blank" rel="noreferrer">
              <Send size={18} aria-hidden="true" />
              <span>{t('Сотрудничество и проекты')}<small>Telegram: @Quakelele</small></span>
            </a>
          </div>
        </Drawer>
      </ConfigProvider>
    </>
  )
}
