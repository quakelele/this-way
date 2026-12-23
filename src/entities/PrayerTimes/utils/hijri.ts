import type { Dayjs } from 'dayjs'

const MONTHS = [
  'мухаррама', 'сафара', 'раби аль-авваля', 'раби ас-сани', 'джумада аль-уля', 'джумада ас-сани',
  'раджаба', 'шаабана', 'рамадана', 'шавваля', 'зуль-каада', 'зуль-хиджжа',
]
const format = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric',
})

/** The date by the calendar of Mecca. */
export function hijriDate(date: Dayjs, t: (key: string) => string) {
  const parts = format.formatToParts(Date.UTC(date.year(), date.month(), date.date(), 12))
  const part = (type: string) => parseInt(parts.find(item => item.type === type)?.value ?? '', 10)
  const month = MONTHS[part('month') - 1]
  return month && part('day') ? `${part('day')} ${t(month)} ${part('year')}` : ''
}
