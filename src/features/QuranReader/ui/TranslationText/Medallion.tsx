import styles from './Medallion.module.scss'

const PETALS = 16
const RADIUS = 21.5

const petal = (index: number) => {
  const angle = index * 2 * Math.PI / PETALS
  return `${(24 + RADIUS * Math.sin(angle)).toFixed(2)} ${(24 - RADIUS * Math.cos(angle)).toFixed(2)}`
}

const ROSETTE = `M${petal(0)}${Array.from({ length: PETALS }, (_, index) => `A4.6 4.6 0 0 1 ${petal(index + 1)}`).join('')}Z`

const Knot = () => (
  <svg className={styles.knot} viewBox="0 0 10 20" width="10" height="20" aria-hidden="true">
    <path d="M5 1 8 5.5 5 10 2 5.5ZM5 10V20" />
  </svg>
)

interface MedallionProps {
  number: number
  label: string
  /** Stands on the other side of the sign where the text is narrow. A sign without it is not shown there. */
  aside?: string
}

/** A number in a rosette, like the signs on the margins of a mushaf. */
export const Medallion = ({ number, label, aside }: MedallionProps) => (
  <div className={styles.rail} data-wide-only={!aside || undefined} aria-hidden="true">
    <div className={styles.sign}>
      <Knot />
      <svg className={styles.rosette} viewBox="0 0 48 48">
        <path d={ROSETTE} />
        <circle cx="24" cy="24" r="16.5" />
        <text x="24" y="24" dy="0.36em">{number}</text>
      </svg>
      <Knot />
      <small>{label}</small>
      {aside && <small className={styles.aside}>{aside}</small>}
    </div>
  </div>
)
