/** A table of times as a picture, to send it to somebody. */
export interface Timetable {
  title: string
  subtitle: string
  head?: string[]
  rows: { cells: string[]; mark?: 'today' | 'friday' }[]
}

const COLORS = {
  light: { page: '#fffaf1', text: '#2b241d', muted: '#65584b', accent: '#a84c08', line: '#eadcc8', today: '#ffdfb8', friday: '#fbeedc' },
  dark: { page: '#15161a', text: '#f7f6f8', muted: '#bebec7', accent: '#ffab57', line: '#2f2d30', today: '#4a2b1a', friday: '#231d1a' },
}
const WIDTH = 1080
const SIDE = 56

export async function drawTimetable({ title, subtitle, head, rows }: Timetable): Promise<Blob> {
  const colors = document.documentElement.dataset.theme === 'dark' ? COLORS.dark : COLORS.light
  const font = (size: number, weight = 400) => `${weight} ${size}px 'Open Sans', sans-serif`
  await Promise.all([400, 600, 700].map(weight => document.fonts.load(font(30, weight), 'Аа')))

  // Two columns are a single day: there is room for bigger letters.
  const isDay = rows[0]?.cells.length === 2
  const rowHeight = isDay ? 104 : 54
  const size = isDay ? 44 : 29
  const top = 220
  const headHeight = head ? 60 : 0
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = top + headHeight + rows.length * rowHeight + 110
  const g = canvas.getContext('2d')
  if (!g) throw new Error('No canvas')

  const write = (text: string, x: number, y: number, style: string, color: string, align: CanvasTextAlign = 'left') => {
    g.font = style
    g.fillStyle = color
    g.textAlign = align
    g.fillText(text, x, y, WIDTH - 2 * SIDE)
  }
  g.textBaseline = 'middle'
  g.fillStyle = colors.page
  g.fillRect(0, 0, WIDTH, canvas.height)
  write(title, SIDE, 82, font(54, 700), colors.text)
  write(subtitle, SIDE, 150, font(32), colors.muted)

  // The first column is on the left edge, the others share the rest.
  const columnAt = (index: number, count: number) => {
    if (index === 0) return SIDE + 20
    if (isDay) return WIDTH - SIDE - 20
    const first = SIDE + 170
    return first + (WIDTH - SIDE - first) * (index - 0.5) / (count - 1)
  }
  const alignOf = (index: number): CanvasTextAlign => index === 0 ? 'left' : isDay ? 'right' : 'center'

  head?.forEach((text, i) => write(text, columnAt(i, head.length), top + 24, font(25, 600), colors.muted, alignOf(i)))
  rows.forEach(({ cells, mark }, row) => {
    const y = top + headHeight + row * rowHeight
    if (mark) {
      g.fillStyle = colors[mark]
      g.fillRect(SIDE, y, WIDTH - 2 * SIDE, rowHeight)
    }
    g.fillStyle = colors.line
    g.fillRect(SIDE, y, WIDTH - 2 * SIDE, 1.5)
    cells.forEach((text, i) => write(text, columnAt(i, cells.length), y + rowHeight / 2 + 2,
      font(size, i === 0 || mark === 'today' || isDay ? 600 : 400), i === 0 && mark ? colors.accent : colors.text, alignOf(i)))
  })
  write('ThisWay', SIDE, canvas.height - 54, font(30, 700), colors.accent)
  write('this-way.vercel.app', WIDTH - SIDE, canvas.height - 54, font(27), colors.muted, 'right')

  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No picture')), 'image/png'))
}

export const pictureFile = (blob: Blob, name: string) => new File([blob], `${name}.png`, { type: 'image/png' })

/** Whether there is a menu of the system that takes pictures. It works only over https. */
export const canSend = (file: File) => !!navigator.canShare?.({ files: [file] })

export async function sendPicture(file: File) {
  try {
    await navigator.share({ files: [file] })
  } catch (error) {
    // Closing the menu is not a failure.
    if ((error as Error).name !== 'AbortError') throw error
  }
}

/** To paste it into a chat on a computer. A phone has the menu for that. */
export const canCopy = () => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches

export const copyPicture = (file: File) => navigator.clipboard.write([new ClipboardItem({ [file.type]: file })])

export function savePicture(file: File, url: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
}
