import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { TafsirSheet } from './TafsirSheet'

interface TafsirButtonProps {
  verseKey: string
  translation?: string
  className?: string
}

export const TafsirButton = ({ className, ...tafsir }: TafsirButtonProps) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  // Each ayah has the button, so the sheet is created only when it is asked for.
  const [used, setUsed] = useState(false)

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" aria-label={`${t('Тафсир')} · ${tafsir.verseKey}`}
        onClick={() => { setUsed(true); setOpen(true) }}>
        <BookOpen size={17} aria-hidden="true" /> {t('Тафсир')}
      </button>
      {used && <TafsirSheet {...tafsir} open={open} onClose={() => setOpen(false)} />}
    </>
  )
}
