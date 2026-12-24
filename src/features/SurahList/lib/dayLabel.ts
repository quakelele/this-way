const two = (value: number) => String(value).padStart(2, '0')

/** "сегодня, 14:35", "вчера, 21:10" or the date, such as 23.12. */
export const dayLabel = (time: number, t: (key: string) => string) => {
  const date = new Date(time)
  const clock = `${two(date.getHours())}:${two(date.getMinutes())}`
  const yesterday = new Date()
  if (date.toDateString() === yesterday.toDateString()) return `${t('сегодня')}, ${clock}`
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return `${t('вчера')}, ${clock}`
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}`
}
