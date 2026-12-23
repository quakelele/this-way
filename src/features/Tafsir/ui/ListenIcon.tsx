import { LoaderCircle, Pause, Play } from 'lucide-react'
import type { AyahTools } from '../model/types'
import styles from './TafsirSheet.module.scss'

export const ListenIcon = ({ playing, loading }: Pick<AyahTools, 'playing' | 'loading'>) => {
  const Icon = loading ? LoaderCircle : playing ? Pause : Play
  return <Icon size={18} className={loading ? styles.spin : undefined} aria-hidden="true" />
}
