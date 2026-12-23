import styles from './PlayingBars.module.scss'

/** Three moving bars: this is what sounds now. */
export const PlayingBars = () => <span className={styles.bars} aria-hidden="true"><i /><i /><i /></span>
