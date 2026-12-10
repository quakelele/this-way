import styles from './HomePage.module.scss'
import { HomeListening } from 'widgets/HomeListening/ui/HomeListening'
import { CustomWidget, RandomAyah } from 'widgets'
import { useTranslation } from 'shared/hooks/useTranslation'

export const HomePage = () => {
  const { t } = useTranslation()
  const title = t('Спокойствие души через Слова Аллаха')
  const accent = t('Слова Аллаха')
  const accentPosition = title.indexOf(accent)
  return (
    <main className={styles.container} data-home-page>
      <div className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.arabicTitle} lang="ar" dir="rtl">الْقُرْآنُ الْكَرِيمُ</div>
          <h1>{accentPosition < 0 ? title : (
            <>{title.slice(0, accentPosition)}<span>{accent}</span>{title.slice(accentPosition + accent.length)}</>
          )}.</h1>
          <p>
            {t(
              'Слушайте чтение Корана от известных чтецов, узнавайте времена молитв и наполняйте день благом. Всё — в одном месте'
            )}
            .
          </p>
          <CustomWidget />
        </div>

        <HomeListening />
      </div>
      <div className={styles.content}>
        <RandomAyah />
      </div>
    </main>
  )
}
