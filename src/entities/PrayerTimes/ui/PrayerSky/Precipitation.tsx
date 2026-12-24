import { useEffect, useRef } from 'react'
import styles from './PrayerSky.module.scss'

interface PrecipitationProps {
  kind: 'rain' | 'snow'
  /** Metres per second. */
  wind: number
  /** How strong it is, 0 to 1. */
  amount: number
}

interface Piece {
  x: number
  y: number
  depth: number
  turn: number
  /** For the snow, each flake has its own: the radius, how fast and how far it sways, how fast it falls. */
  size: number
  sway: number
  swing: number
  speed: number
}

/** The strongest ones. */
const AMOUNT = { rain: 190, snow: 260 }

/** Rain or snow over the picture. The colour is in the styles, as it depends on the sky and the theme. */
export const Precipitation = ({ kind, wind, amount }: PrecipitationProps) => {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    // Places are shares of the canvas; `depth` is from the far ones, 0, to the near ones, 1.
    const pieces: Piece[] = Array.from({ length: Math.round(AMOUNT[kind] * amount) }, () => ({
      x: Math.random(), y: Math.random(), depth: Math.random(), turn: Math.random() * 6.28,
      // Most of them are tiny, a large one is rare.
      size: 0.45 + 1.55 * Math.random() ** 3, sway: 0.5 + 1.9 * Math.random(),
      swing: 4 + 22 * Math.random(), speed: 0.65 + 0.7 * Math.random(),
    }))
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Strong rain and snow are denser and only a little faster.
    const force = 0.85 + 0.2 * amount
    const slant = Math.min(1, wind / 20)
    let width = 0
    let height = 0
    let request = 0
    let last = 0
    let isSeen = true

    const draw = (dt: number) => {
      context.clearRect(0, 0, width, height)
      context.fillStyle = context.strokeStyle = getComputedStyle(canvas).color
      context.lineCap = 'round'
      for (const piece of pieces) {
        const { depth } = piece
        const fall = (420 + 320 * depth) * force
        const [vx, vy] = kind === 'rain'
          ? [fall * (0.06 + 0.28 * slant), fall]
          : [8 + 60 * slant + Math.sin(piece.turn) * piece.swing, (20 + 22 * piece.size) * piece.speed * force]
        piece.turn += dt * piece.sway
        // What leaves on one side comes in on the other.
        piece.x = (piece.x + vx * dt / width) % 1
        piece.y += vy * dt / height
        if (piece.y > 1) {
          piece.y %= 1
          piece.x = Math.random()
        }
        const [x, y] = [piece.x * width, piece.y * (height + 24) - 12]
        context.globalAlpha = kind === 'rain' ? 0.18 + 0.4 * depth : 0.5 + 0.5 * depth
        context.beginPath()
        if (kind === 'rain') {
          const length = 0.018 + 0.016 * depth
          context.lineWidth = (0.8 + 0.6 * depth) * force
          context.moveTo(x, y)
          context.lineTo(x - vx * length, y - vy * length)
          context.stroke()
        } else {
          context.arc(x, y, piece.size, 0, 6.29)
          context.fill()
        }
      }
    }
    const loop = (time: number) => {
      draw(Math.min(0.05, (time - last) / 1000))
      last = time
      request = requestAnimationFrame(loop)
    }
    const run = () => {
      cancelAnimationFrame(request)
      if (!width || !height) return
      if (still.matches) draw(0)
      else if (isSeen) {
        last = performance.now()
        request = requestAnimationFrame(loop)
      }
    }

    const size = new ResizeObserver(() => {
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      run()
    })
    size.observe(canvas)
    // Scrolled away, it does not use the battery.
    const sight = new IntersectionObserver(([entry]) => {
      isSeen = entry.isIntersecting
      run()
    })
    sight.observe(canvas)
    still.addEventListener('change', run)

    return () => {
      cancelAnimationFrame(request)
      size.disconnect()
      sight.disconnect()
      still.removeEventListener('change', run)
    }
  }, [kind, wind, amount])

  return <canvas ref={ref} className={styles.drops} />
}
