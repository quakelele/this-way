import type { AllahName } from 'entities/AllahNames/model/names'
import type { QuranTrack } from 'features/QuranPlayer/model/playerContext'

export const nameTrack = ({ number, arabic }: AllahName): QuranTrack =>
  ({ kind: 'name', number, text: arabic, url: `/audio/names/${number}.mp3` })
