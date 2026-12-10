import { Fragment } from 'react'
import { Tooltip } from 'antd'
import type { MushafWord } from '../../model/types'
import styles from './MushafLine.module.scss'

interface Props {
  words: MushafWord[]
  playingWord: number | null
  onPlayWord: (word: MushafWord) => void
}

export const MushafLine = ({ words, onPlayWord, playingWord }: Props) => {
  return (
    <div className={styles.row}>
      <div className={styles.line} data-mushaf-line>
        {words.map(word => (
          <Fragment key={word.id}>
            {word.char_type_name !== 'end' && (
              <Tooltip title={[word.translation.text, word.transliteration.text].filter(Boolean).join(' · ')}
                placement="top">
                {word.audio_url ? (
                  <button type="button" className={styles.word} onClick={() => onPlayWord(word)}
                    data-playing={playingWord === word.id || undefined}>
                    {word.text_uthmani}
                  </button>
                ) : (
                  <span className={styles.word}>{word.text_uthmani}</span>
                )}
              </Tooltip>
            )}
            {word.isLastInVerse && (
              <span className={styles.verseNumber}>{`﴿${word.verse_number.toLocaleString('ar-EG')}﴾`}</span>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
