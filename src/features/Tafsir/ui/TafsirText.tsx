import { useTranslation } from 'shared/hooks/useTranslation'
import type { useTafsir } from '../hooks/useTafsir'
import styles from './TafsirText.module.scss'

type TafsirTextProps = Pick<ReturnType<typeof useTafsir>, 'range' | 'paragraphs' | 'loaded' | 'failed' | 'retry'>

export const TafsirText = ({ range, paragraphs, loaded, failed, retry }: TafsirTextProps) => {
  const { t } = useTranslation()

  if (failed) {
    return (
      <div role="alert" className={styles.text}>
        <p>{t('Не удалось загрузить толкование')}</p>
        <button type="button" className={styles.retry} onClick={retry}>{t('Повторить')}</button>
      </div>
    )
  }
  if (!loaded) {
    return (
      <div role="status" aria-label={t('Загрузка')} className={styles.skeleton}>
        {Array.from({ length: 7 }, (_, index) => <i key={index} />)}
      </div>
    )
  }
  return (
    <div lang="ru" className={styles.text}>
      {range && <p className={styles.group}>{t('Общее толкование аятов')} {range}</p>}
      {paragraphs.length
        ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
        : <p>{t('К этому аяту толкования нет')}</p>}
    </div>
  )
}
