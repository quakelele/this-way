import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'shared/hooks/useTranslation'
import { QUARTER_SIGN } from '../../lib/quranParts'
import type { pageParts } from '../../lib/quranParts'

const QUARTERS = ['', '¼', '½', '¾']

interface Props {
  parts: ReturnType<typeof pageParts>
  onClick: () => void
}

/** What part of the Quran the page is in, and which part begins on it. */
export const MushafParts = ({ parts: { juz, hizb, start }, onClick }: Props) => {
  const { t } = useTranslation()
  return (
    <>
      <button type="button" aria-haspopup="dialog" title={t('Выбрать джуз или хизб')} onClick={onClick}>
        {t('Джуз')} {juz} · {t('Хизб')} {hizb} <ChevronDown size={14} aria-hidden="true" />
      </button>
      {start && (
        <strong>
          <span aria-hidden="true">{QUARTER_SIGN}</span>{' '}
          {start.juzBegins ? `${t('Джуз')} ${start.juz}` : `${t('Хизб')} ${start.hizb}`}
          {' · '}{QUARTERS[start.quarter] || t('начало')} · {start.verseKey}
        </strong>
      )}
    </>
  )
}
