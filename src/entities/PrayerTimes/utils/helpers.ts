import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import type { NextPrayer, TodayPrayerTime } from '../model/types'

dayjs.extend(utc)
dayjs.extend(timezone)

export type ScheduledPrayer = TodayPrayerTime & { timestamp: number }

export function useCurrentTime(zone?: string): Dayjs {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let timer: number
    const tick = () => {
      const current = Date.now()
      setNow(current)
      window.clearTimeout(timer)
      timer = window.setTimeout(tick, 60000 - current % 60000)
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
    }
  }, [])

  return zone ? dayjs(now).tz(zone) : dayjs(now)
}

function pluralize(value: number, forms: [string, string, string]) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1]
  return forms[2]
}

/** «2 ч 16 мин»; nothing for zero. */
export function shortDuration(diff: number, t: (key: string) => string) {
  const [hours, minutes] = [Math.floor(diff / 60), diff % 60]
  return [
    hours && t('{{hours}} ч').replace('{{hours}}', String(hours)),
    minutes && t('{{minutes}} мин').replace('{{minutes}}', String(minutes)),
  ].filter(Boolean).join(' ')
}

export function getNextPrayer(
  prayers: ScheduledPrayer[],
  now: Dayjs,
  t: (key: string) => string,
): NextPrayer | null {
  const minute = Math.floor(now.valueOf() / 60000) * 60000
  const next = prayers.find(prayer => prayer.timestamp >= minute)
  if (!next) return null

  const diff = Math.round((next.timestamp - minute) / 60000)
  if (diff === 0) return { ...next, diff, remaining: t('Сейчас') }

  const hours = Math.floor(diff / 60)
  const minutes = diff % 60
  const parts = []
  if (hours) parts.push(`${hours} ${pluralize(hours, [t('час'), t('часа'), t('часов')])}`)
  if (minutes) parts.push(`${minutes} ${pluralize(minutes, [t('минута'), t('минуты'), t('минут')])}`)

  const duration = parts.join(` ${t('и')} `)
  return {
    ...next,
    diff,
    duration,
    remaining: t('До молитвы шаблон')
      .replace('{{prayer}}', t(next.prayer))
      .replace('{{time}}', duration),
  }
}

export function getCurrentPrayer(prayers: ScheduledPrayer[], now: Dayjs): string | null {
  const current = [...prayers].reverse().find(prayer => prayer.timestamp <= now.valueOf())
  return current?.key === 'Sunrise' ? null : current?.key ?? null
}
