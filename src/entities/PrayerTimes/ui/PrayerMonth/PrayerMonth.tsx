import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Drawer, Spin } from 'antd'
import type { Dayjs } from 'dayjs'
import { CalendarDays, ChevronLeft, ChevronRight, Share2 } from 'lucide-react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import type { PrayerLocation } from 'app/store/slice/locationForm'
import { useGetPrayerMonthQuery } from 'entities/LocationSetting/api/locationApi'
import { UNKNOWN_CITY } from 'entities/LocationSetting/lib/places'
import { monthQuery } from 'entities/PrayerTimes/hooks/usePrayerTimes'
import type { TodayPrayerTime } from 'entities/PrayerTimes/model/types'
import { parsePrayers } from 'entities/PrayerTimes/utils/schedule'
import type { Timetable } from 'entities/PrayerTimes/utils/timetable'
import { useLocalizedDate } from 'shared/hooks/useLocalizedDate'
import { useTranslation } from 'shared/hooks/useTranslation'
import { ShareSheet } from '../ShareSheet/ShareSheet'
import styles from './PrayerMonth.module.scss'

interface PrayerMonthProps {
  location: PrayerLocation
  today: Dayjs
  prayers: TodayPrayerTime[]
}

const COLUMNS = [
  ['Fajr', 'Фаджр'], ['Sunrise', 'Восх.'], ['Dhuhr', 'Зухр'], ['Asr', 'Аср'], ['Maghrib', 'Магр.'], ['Isha', 'Иша'],
] as const
const HEAD = COLUMNS.map(([, label]) => label)

/** Two cards under the list: the timetable of the month, and a picture of today to send. */
export const PrayerMonth = ({ location, today, prayers }: PrayerMonthProps) => {
  const { t } = useTranslation()
  const lang = useSelector((state: RootState) => state.language.lang.localLanguage) || 'ru'
  const localizedDate = useLocalizedDate(today)
  const [open, setOpen] = useState(false)
  // Only this month and the next: those are kept for the time without the internet.
  const [isNext, setIsNext] = useState(false)
  const [shared, setShared] = useState<{ table: Timetable; name: string } | null>(null)
  const todayRow = useRef<HTMLTableRowElement>(null)
  const first = today.startOf('month').add(isNext ? 1 : 0, 'month')
  const month = first.format('YYYY-MM')
  const { currentData, isFetching, isError, refetch } = useGetPrayerMonthQuery(monthQuery(location, month), { skip: !open })

  const city = location.isGuess || location.city === UNKNOWN_CITY ? t(location.city) : location.city
  const name = first.locale(lang).format('MMMM YYYY')
  const title = name.charAt(0).toUpperCase() + name.slice(1)
  const days = Object.entries(currentData ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([date, timings]) => {
    const parsed = parsePrayers(timings, location.timezone)
    const day = first.date(Number(date.slice(8))).locale(lang)
    return {
      date, number: day.date(), weekday: day.format('dd'),
      // By the key: in the north the order of the prayers may differ.
      times: COLUMNS.map(([key]) => parsed.find(prayer => prayer.key === key)?.time ?? '—'),
      mark: date === today.format('YYYY-MM-DD') ? 'today' as const : day.day() === 5 ? 'friday' as const : undefined,
    }
  })
  const isLoaded = days.length > 0

  useEffect(() => {
    if (open && isLoaded) todayRow.current?.scrollIntoView({ block: 'center' })
  }, [open, isLoaded, month])

  const share = (table: Timetable, name: string) => setShared({ table, name })
  const shareDay = () => share({
    title: t('Время намаза'), subtitle: `${city} · ${localizedDate}`,
    rows: prayers.map(({ prayer, time }) => ({ cells: [t(prayer), time] })),
  }, today.format('YYYY-MM-DD'))
  const shareMonth = () => share({
    title, subtitle: `${t('Время намаза')} · ${city}`, head: ['', ...HEAD.map(t)],
    rows: days.map(({ number, weekday, times, mark }) => ({ cells: [`${number}  ${weekday}`, ...times], mark })),
  }, month)

  return (
    <>
      <div className={styles.cards}>
        <button type="button" onClick={() => { setIsNext(false); setOpen(true) }}>
          <i><CalendarDays size={20} aria-hidden="true" /></i>
          <b>{t('Расписание')}</b>
          <span>{t('на весь месяц')}</span>
        </button>
        <button type="button" onClick={shareDay}>
          <i><Share2 size={20} aria-hidden="true" /></i>
          <b>{t('Поделиться')}</b>
          <span>{t('время на сегодня')}</span>
        </button>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} placement="bottom" height="92dvh"
        title={`${t('Расписание')} · ${city}`} classNames={{ body: styles.body }}
        footer={
          <Button type="primary" size="large" block disabled={!isLoaded} icon={<Share2 size={17} aria-hidden="true" />}
            onClick={shareMonth}>
            {t('Поделиться расписанием')}
          </Button>
        }>
        <div className={styles.months}>
          <button type="button" disabled={!isNext} onClick={() => setIsNext(false)} aria-label={t('Предыдущий месяц')}><ChevronLeft size={22} /></button>
          <b aria-live="polite">{title}</b>
          <button type="button" disabled={isNext} onClick={() => setIsNext(true)} aria-label={t('Следующий месяц')}><ChevronRight size={22} /></button>
        </div>
        {isLoaded ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th aria-label={t('День')} />
                {HEAD.map(label => <th key={label}>{t(label)}</th>)}
              </tr>
            </thead>
            <tbody>
              {days.map(({ date, number, weekday, times, mark }) => (
                <tr key={date} data-mark={mark} ref={mark === 'today' ? todayRow : undefined}
                  aria-current={mark === 'today' ? 'date' : undefined}>
                  <th scope="row">{number}<small>{weekday}</small></th>
                  {times.map((time, i) => <td key={i}>{time}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        ) : isFetching ? <Spin className={styles.loading} /> : isError && (
          <Alert type="error" showIcon message={t('Не удалось загрузить расписание')}
            action={<Button size="small" onClick={() => void refetch()}>{t('Повторить')}</Button>} />
        )}
      </Drawer>
      <ShareSheet item={shared} onClose={() => setShared(null)} />
    </>
  )
}
