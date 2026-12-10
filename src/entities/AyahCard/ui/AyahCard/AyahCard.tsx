import { Card } from 'antd'
import type { ReactNode } from 'react'

import styles from './AyahCard.module.scss'
import { BookOpen } from 'lucide-react'

import { AyahItem } from 'entities'

import { surahs } from 'entities/AyahCard/model/surahs'
import type { Translation } from 'shared/model/types'
import { useTranslation } from 'shared/hooks/useTranslation'

type Props = {
  verse_key: string
  text: string
  translations: Translation[]
  audioActions?: ReactNode
}

export const AyahCard = ({ verse_key, text, translations, audioActions }: Props) => {
  const { t } = useTranslation()
  const surahName = verse_key.split(':')[0]

  return (
    <Card
      className={styles.card}
      hoverable>
      <div className={styles.header}>
        <div className={styles.surahInfo}>
          <div className={styles.surahNumber}>{surahName}</div>
          <div className={styles.ayahInfo}>
            <BookOpen
              size={15}
              className={styles.bookIcon}
            />
            <span>
              {`${t(surahs[surahName].russian)} ${surahs[surahName].arabic}`}
            </span>
          </div>
        </div>
        {audioActions}
      </div>

      {translations.map(translation => (
        <AyahItem
          key={translation.resource_id}
          surahKey={verse_key}
          arabianText={text}
          {...translation}
        />
      ))}
    </Card>
  )
}
//   const [favorites, setFavorites] = useState<Verse[]>([])
//   const toggle = (verse) => {
//     const updated = favorites.find(item => item.name === verse.id)
//   }
