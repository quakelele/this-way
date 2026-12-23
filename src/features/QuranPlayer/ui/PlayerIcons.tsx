import { LoaderCircle } from 'lucide-react'

interface IconProps { size: number }

const frame = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true })

/** The signs of the player: with soft corners, unlike those of lucide. */
const PlayIcon = ({ size }: IconProps) => (
  <svg {...frame(size)}><path d="M7 5.7c0-1.7 1.9-2.8 3.4-1.9l10 6.3c1.4.9 1.4 2.9 0 3.8l-10 6.3C8.9 21.1 7 20 7 18.3z" /></svg>
)

const PauseIcon = ({ size }: IconProps) => (
  <svg {...frame(size)}><rect x="5.5" y="3.8" width="4.4" height="16.4" rx="1.9" /><rect x="14.1" y="3.8" width="4.4" height="16.4" rx="1.9" /></svg>
)

export const NextIcon = ({ size }: IconProps) => (
  <svg {...frame(size)}><path d="M3.5 6.6c0-1.5 1.7-2.4 2.9-1.6l8.3 5.3c1.2.8 1.2 2.6 0 3.4L6.4 19c-1.2.8-2.9-.1-2.9-1.6z" /><rect x="18.3" y="4.8" width="2.2" height="14.4" rx="1.1" /></svg>
)

export const PreviousIcon = ({ size }: IconProps) => (
  <svg {...frame(size)}><g transform="matrix(-1 0 0 1 24 0)"><path d="M3.5 6.6c0-1.5 1.7-2.4 2.9-1.6l8.3 5.3c1.2.8 1.2 2.6 0 3.4L6.4 19c-1.2.8-2.9-.1-2.9-1.6z" /><rect x="18.3" y="4.8" width="2.2" height="14.4" rx="1.1" /></g></svg>
)

const lines = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const CloseIcon = ({ size }: IconProps) => (
  <svg {...frame(size)} {...lines}><path d="M6 6l12 12M18 6L6 18" /></svg>
)

export const QueueIcon = ({ size }: IconProps) => (
  <svg {...frame(size)}><path {...lines} d="M4 6h16M4 12h8M4 18h7" /><path d="M15 12.6c0-1 1.1-1.6 1.9-1.1l5 3.2c.8.5.8 1.7 0 2.2l-5 3.2c-.8.5-1.9-.1-1.9-1.1z" /></svg>
)

interface MainIconProps extends IconProps {
  playing: boolean
  loading: boolean
  /** Turns the sign of loading. */
  spin?: string
}

/** What the main button shows now. */
export const MainIcon = ({ size, playing, loading, spin }: MainIconProps) => {
  if (loading) return <LoaderCircle size={size} className={spin} aria-hidden="true" />
  return playing ? <PauseIcon size={size} /> : <PlayIcon size={size} />
}
