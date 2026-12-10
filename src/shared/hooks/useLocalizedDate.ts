import type { Dayjs } from 'dayjs'
import 'dayjs/locale/ru'
import 'dayjs/locale/az'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'

export const useLocalizedDate = (time: Dayjs, locationName?: string) => {
  const lang = useSelector((state: RootState) => state.language.lang.localLanguage) || 'ru'
  const date = time.locale(lang).format('dddd, D MMMM')
  const capitalizedDate = date.charAt(0).toUpperCase() + date.slice(1)

  return locationName ? `${capitalizedDate} | ${locationName}` : capitalizedDate
}
