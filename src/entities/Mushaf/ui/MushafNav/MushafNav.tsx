import { useEffect } from 'react'
import type { FormEvent } from 'react'
import { ConfigProvider, Select } from 'antd'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useAntdTheme } from 'shared/hooks/useAntdTheme'
import { useTranslation } from 'shared/hooks/useTranslation'
import { JUZ_PAGES, juzOfPage } from '../../lib/juzPages'
import styles from './MushafNav.module.scss'

const JUZ_OPTIONS = JUZ_PAGES.map((_, index) => ({ value: index + 1, label: index + 1 }))

interface Props {
  page: number
  lastPage: number
  setPage: (page: number) => void
}

/** Turns the pages over the mushaf on a computer. The next page is on the left, as in the book. */
export const MushafNav = ({ page, lastPage, setPage }: Props) => {
  const { t } = useTranslation()
  const antdTheme = useAntdTheme({ colorPrimary: '#ffa54f', colorBgElevated: '#181b20' })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      const next = event.key === 'ArrowLeft' ? page + 1 : event.key === 'ArrowRight' ? page - 1 : 0
      if (next < 1 || next > lastPage) return
      // The arrows belong to the field, the list or the window that is being used.
      if ((event.target as HTMLElement).closest('input, select, textarea, [role="dialog"]')) return
      event.preventDefault()
      setPage(next)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [page, lastPage, setPage])

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('page') as HTMLInputElement
    const next = Math.min(lastPage, parseInt(field.value, 10))
    if (next >= 1) setPage(next)
    field.blur()
  }

  return (
    <nav className={styles.nav} aria-label={t('Мусхаф')}>
      <div className={styles.juz}>
        {t('Джуз')}
        <ConfigProvider theme={antdTheme}>
          <Select value={juzOfPage(page)} onChange={juz => setPage(JUZ_PAGES[juz - 1])} variant="borderless"
            popupMatchSelectWidth={false} aria-label={t('Джуз')} options={JUZ_OPTIONS}
            optionRender={({ value }) => (
              <span className={styles.option}><b>{value}</b> {t('Страница').toLowerCase()} {JUZ_PAGES[Number(value) - 1]}</span>
            )} />
        </ConfigProvider>
      </div>
      <div className={styles.pages}>
        <button type="button" disabled={page >= lastPage} onClick={() => setPage(page + 1)}
          aria-label={t('Следующая страница')} title={t('Следующая страница')}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <form onSubmit={onSubmit}>
          <label>
            {t('Страница')}
            {/* Built anew for each page, so that it always shows where the reader is. */}
            <input key={page} name="page" defaultValue={page} inputMode="numeric" maxLength={3} autoComplete="off"
              onFocus={event => event.target.select()} onBlur={event => { event.target.value = String(page) }} />
          </label>
          <span>{t('из')} {lastPage}</span>
        </form>
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}
          aria-label={t('Предыдущая страница')} title={t('Предыдущая страница')}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
