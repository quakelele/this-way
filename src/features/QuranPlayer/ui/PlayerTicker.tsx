import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import styles from './QuranPlayer.module.scss'

export const PlayerTicker = ({ text, playing }: { text: string; playing: boolean }) => {
  const windowRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [distance, setDistance] = useState(0)

  useEffect(() => {
    const viewport = windowRef.current
    const content = textRef.current
    if (!viewport || !content) return
    const resize = () => setDistance(Math.max(0, content.scrollWidth - viewport.clientWidth))
    const observer = new ResizeObserver(resize)
    observer.observe(viewport)
    observer.observe(content)
    resize()
    return () => observer.disconnect()
  }, [text])

  return (
    <div className={styles.ticker} ref={windowRef} lang="ar" dir="rtl" title={text}>
      <span ref={textRef} data-motion={distance > 1 || undefined} data-playing={playing || undefined}
        style={{ '--ticker-distance': `${distance}px`, '--ticker-time': `${Math.max(8, distance / 26 + 4)}s` } as CSSProperties}>
        {text}
      </span>
    </div>
  )
}
