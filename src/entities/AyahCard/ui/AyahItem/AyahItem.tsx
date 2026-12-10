import { Tag } from 'antd'
import styles from './AyahItem.module.scss'
import { CopyButton } from 'shared/ui/CopyButton/CopyButton'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'

type Props = {
  text: string
  surahKey: string
  arabianText: string
}

export const AyahItem = ({
  text: russianText,
  surahKey,
  arabianText,
}: Props) => {
  const plainText = stripHtml(russianText) // 👈 очищенный текст🪶📜🌕ִֶָ☾♡
  // const [, setCurrentHighlight] = useState(-1);
  const arabicAndTranslateCopy = `📖 ${surahKey}
    \n\n🕋 ${arabianText}\n\n 
    ${plainText}`
  return (
    <div className={styles.verseContainer}>
      <div className={styles.arabicText}>
        <Tag
          bordered={false}
          color="lime">
          {surahKey.split(':')[1]}
        </Tag>
        <p lang="ar" dir="rtl">{arabianText}</p>
      </div>
      <div className={styles.translation}>
        <div
          dangerouslySetInnerHTML={{ __html: russianText }}
          className={styles.translationText}></div>
      </div>
      <div className={styles.buttonBlock}>
        <CopyButton text={arabicAndTranslateCopy} />
      </div>
    </div>
  )
}
//                 "translations": [
//                   {
//                     "text": "О те, которые уверовали! Не входите в дома \u003Cem\u003EПророка\u003C/em\u003E, если только вас не пригласят на трапезу, но не дожидайтесь ее приготовления (не приходите заранее). Если же вас пригласят, то входите, а когда поедите, то расходитесь и не усаживайтесь для разговоров. Этим вы причиняете неудобство \u003Cem\u003EПророку\u003C/em\u003E. Он стыдится вас, но Аллах не стыдится истины. Если вы просите у них (жен \u003Cem\u003EПророка\u003C/em\u003E) какую-либо утварь, то просите у них через завесу. Так будет чище для ваших сердец и их сердец. Вам не подобает ни обижать Посланника Аллаха, ни жениться на его женах после его смерти. Воистину, это является великим грехом перед Аллахом.",
//                     "resource_id": 45,
//                     "name": "Russian Translation ( Elmir Kuliev )",
//                     "language_name": "russian"
//                   }
//                 ]
