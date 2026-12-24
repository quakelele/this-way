import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import styles from './WavingFlag.module.scss'

/** Room around the cloth for the waves, in pixels. */
const PAD = 9
/** How deep the torn lower edge goes. */
const TORN = 6
/** The same for the edges on the sides. */
const FRAYED = 6

/** Always the same tears: 0 to 1, by the place on the edge. */
const tear = (i: number) => {
  const noise = Math.sin(i * 12.9898) * 43758.5453
  const rough = noise - Math.floor(noise)
  // Here and there a deeper one.
  return i % 7 === 3 ? 0.75 + rough * 0.25 : rough * 0.5
}

const loadIcon = (svg: SVGElement) => new Promise<HTMLImageElement>((resolve, reject) => {
  const copy = svg.cloneNode(true) as SVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('stroke', getComputedStyle(svg).color)
  // Drawn larger, so it is sharp on any screen.
  copy.setAttribute('width', '96')
  copy.setAttribute('height', '96')
  const image = new Image()
  image.onload = () => resolve(image)
  image.onerror = reject
  image.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`
})

/** The cloth with everything written on it, still flat. */
const paint = (
  box: HTMLElement, cloth: HTMLCanvasElement, ratio: number, icon: HTMLImageElement | null, colors: string[], seed: number,
) => {
  const { width, height, left, top } = box.getBoundingClientRect()
  cloth.width = Math.round(width * ratio)
  cloth.height = Math.round((height + TORN) * ratio)
  const ctx = cloth.getContext('2d')
  if (!ctx || !width) return
  ctx.scale(ratio, ratio)

  ctx.beginPath()
  // The sides are torn too, the words are between them.
  const rows = Math.round(height / 4)
  for (let i = 0; i <= rows; i++) ctx.lineTo(width - FRAYED * tear(i + seed + 20), height * i / rows)
  const steps = Math.round((width - FRAYED) / 4)
  for (let i = steps; i >= 0; i--) ctx.lineTo((width - FRAYED) * i / steps, height + TORN * (1 - tear(i + seed)))
  for (let i = rows; i >= 0; i--) ctx.lineTo(FRAYED * tear(i + seed + 40), height * i / rows)
  ctx.closePath()
  ctx.save()
  ctx.clip()
  const fill = ctx.createLinearGradient(0, 0, width, height)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, width, height + TORN)
  // The threads of the cloth, and the hem at the top.
  ctx.fillStyle = '#ffffff0b'
  for (let y = 0; y < height + TORN; y += 2) ctx.fillRect(0, y, width, 0.7)
  ctx.fillStyle = '#ffd58f59'
  ctx.fillRect(0, 0, width, 1)
  ctx.restore()
  ctx.textBaseline = 'middle'
  for (const child of box.querySelectorAll('*')) {
    const place = child.getBoundingClientRect()
    const [x, y] = [place.left - left, place.top - top]
    if (child.tagName === 'svg' && icon) ctx.drawImage(icon, x, y, place.width, place.height)
    // Only the words themselves, not what holds them.
    if (!(child instanceof HTMLElement) || child.children.length || !child.textContent || !place.width) continue
    const style = getComputedStyle(child)
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    ctx.fillStyle = style.color
    ctx.fillText(child.textContent ?? '', x, y + place.height / 2 + 0.5)
  }
}

interface WavingFlagProps {
  className?: string
  /** From left to right. Should be the same array every time. */
  colors: string[]
  /** Another one gives other tears and other waves. */
  seed?: number
  /** Metres per second, 0 to 20. */
  wind: number
  children: ReactNode
}

/** A plate that is a flag in the air: it waves together with what is written on it. */
export const WavingFlag = ({ className, colors, seed = 0, wind, children }: WavingFlagProps) => {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const blows = useRef(wind)
  const repaint = useRef<(() => void) | null>(null)

  useEffect(() => {
    const [holder, view] = [box.current, canvas.current]
    const ctx = view?.getContext('2d')
    if (!holder || !view || !ctx) return
    const cloth = document.createElement('canvas')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let [icon, iconOf, ratio, request, last]: [HTMLImageElement | null, string, number, number, number] = [null, '', 1, 0, 0]
    let drawn = 0
    let gone = false
    let phase = seed
    let force = blows.current

    const draw = (time: number) => {
      const [width, height] = [cloth.width, cloth.height]
      if (!width) return
      const pad = PAD * ratio
      // The wind changes smoothly. In a calm the cloth hangs and hardly moves, in a storm it beats;
      // the waves have a limit, so the words can always be read.
      const passed = Math.min(0.1, Math.max(0, (time - drawn) / 1000))
      drawn = time
      force += (blows.current - force) * Math.min(1, passed)
      phase += passed * (0.35 + 0.13 * force)
      const swing = 0.3 + 0.9 * Math.min(1, force / 12)
      const droop = 4 * Math.max(0, 1 - force / 4)
      // Nothing holds it: the whole of it waves, a little more at the right, and in a calm both ends hang.
      const wave = (share: number) => ratio * (droop * (2 * share - 1) ** 2
        + (0.55 + 0.45 * share) * swing * (2.6 * Math.sin(share * 7.5 - phase * 3.1) + 0.9 * Math.sin(share * 13 - phase * 4.7 + 1)))
      ctx.clearRect(0, 0, view.width, view.height)
      ctx.globalCompositeOperation = 'source-over'
      const step = Math.max(1, Math.round(ratio / 1.5))
      for (let x = 0; x < width; x += step) {
        const part = Math.min(step, width - x)
        ctx.drawImage(cloth, x, 0, part, height, x, pad + wave(x / width), part, height)
      }
      // The folds: light on the slopes that look up, shade on the others. Only over the cloth.
      ctx.globalCompositeOperation = 'source-atop'
      const folds = ctx.createLinearGradient(0, 0, width, 0)
      for (let i = 0; i <= 28; i++) {
        const share = i / 28
        const slope = (wave(share + 0.01) - wave(share - 0.01)) / ratio * 2.2
        const light = Math.max(-1, Math.min(1, slope))
        folds.addColorStop(share, light > 0 ? `rgba(20,10,2,${light * 0.3})` : `rgba(255,226,170,${-light * 0.2})`)
      }
      ctx.fillStyle = folds
      ctx.fillRect(0, 0, width, view.height)
    }

    const loop = (time: number) => {
      request = requestAnimationFrame(loop)
      // 20 frames a second are enough for a cloth.
      if (time - last < 47) return
      last = time
      draw(time)
    }
    const start = () => {
      cancelAnimationFrame(request)
      if (still.matches) draw(600)
      else request = requestAnimationFrame(loop)
    }

    const update = () => {
      ratio = Math.min(3, window.devicePixelRatio || 1)
      paint(holder, cloth, ratio, icon, colors, seed)
      if (view.width !== cloth.width || view.height !== cloth.height + 2 * PAD * ratio) {
        view.width = cloth.width
        view.height = cloth.height + Math.round(2 * PAD * ratio)
        view.style.cssText = `left:0;top:${-PAD}px;width:${view.width / ratio}px;height:${view.height / ratio}px`
      }
      if (still.matches) draw(600)
      const svg = holder.querySelector('svg')
      if (!svg || svg.outerHTML === iconOf) return
      iconOf = svg.outerHTML
      loadIcon(svg).then(image => {
        if (gone) return
        icon = image
        update()
      }).catch(() => {})
    }

    update()
    start()
    repaint.current = update
    const watch = new ResizeObserver(update)
    watch.observe(holder)
    still.addEventListener('change', start)
    void document.fonts?.ready.then(() => { if (!gone) update() })
    return () => {
      gone = true
      cancelAnimationFrame(request)
      watch.disconnect()
      still.removeEventListener('change', start)
      repaint.current = null
    }
  }, [colors, seed])

  useEffect(() => { blows.current = wind }, [wind])
  // The words have changed.
  useEffect(() => repaint.current?.())

  return (
    <div ref={box} className={`${styles.flag} ${className ?? ''}`}>
      {children}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  )
}
