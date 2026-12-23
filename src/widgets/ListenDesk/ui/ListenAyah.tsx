import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import type { RootState } from 'app/store/store'
import { stripHtml } from 'entities/AyahCard/helpers/stripHtml'
import { AyahWords } from 'entities/AyahCard/ui/AyahWords/AyahWords'
import { loadFont } from 'entities/Mushaf/lib/mushafFont'
import { useWordAudio } from 'features/QuranPlayer/model/playerContext'
import { useSpokenWord } from 'features/QuranPlayer/model/useSpokenWord'
import { useGetVerseQuery } from 'features/QuranReader/api/quranApi'
import { useTextSize } from 'features/QuranReader/hooks/useTextSize'
import { optionsQuranReader } from 'features/QuranReader/lib/optionsQuranReader'
import { useTranslation } from 'shared/hooks/useTranslation'
import { AyahGlyphs } from './AyahGlyphs'
import styles from './ListenDesk.module.scss'

interface ListenAyahProps {
  chapterId: number
  verse: number
  count: number
  live: boolean
}

/** The ayah that sounds, in large letters, with its translation. */
export const ListenAyah = ({ chapterId, verse, count, live }: ListenAyahProps) => {
  const { t } = useTranslation()
  const language = useSelector((state: RootState) => state.language.lang)
  const translation = optionsQuranReader.find(option => option.value === language.translationLanguage) ?? optionsQuranReader[0]
  const { style } = useTextSize()
  const { playingWord, playWord } = useWordAudio()
  const verseKey = `${chapterId}:${verse}`
  const { currentData, isError, refetch } = useGetVerseQuery({ verseKey, translation: translation.value })
  // The next ayah is ready before the reciter comes to it.
  const { currentData: following } = useGetVerseQuery({ verseKey: `${chapterId}:${verse + 1}`, translation: translation.value }, { skip: verse >= count })
  const ayah = currentData?.verse
  const spoken = useSpokenWord(live)
  // The letters come from the fonts of the mushaf pages the ayah is on. Without them there is the usual text.
  const [letters, setLetters] = useState<{ key: string; ok: boolean } | null>(null)
  useEffect(() => {
    if (!ayah) return
    let active = true
    const show = (ok: boolean) => { if (active) setLetters({ key: ayah.verse_key, ok }) }
    if (ayah.words.every(word => word.code_v2)) {
      Promise.all([...new Set(ayah.words.map(word => word.page_number))].map(loadFont)).then(() => show(true), () => show(false))
    } else show(false)
    return () => { active = false }
  }, [ayah])
  useEffect(() => {
    following?.verse.words.forEach(word => { loadFont(word.page_number).catch(() => { /* Asked for again when it is needed. */ }) })
  }, [following])
  const ready = letters?.key === verseKey
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => { box.current?.scrollTo({ top: 0 }) }, [verseKey])

  // A long ayah moves after the reciter inside its own window.
  useEffect(() => {
    const word = spoken === null ? null : box.current?.querySelector('[data-spoken]')
    if (!word || !box.current) return
    const { top, bottom, height } = box.current.getBoundingClientRect()
    const place = word.getBoundingClientRect()
    if (place.top >= top && place.bottom <= bottom) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.current.scrollBy({ top: place.top - top - height / 4, behavior: calm ? 'auto' : 'smooth' })
  }, [spoken])

  return (
    <div className={styles.ayah} ref={box} style={style} tabIndex={0} role="group" aria-label={`${t('Аят')} ${verseKey}`}>
      {ayah && ready ? (
        <div key={verseKey} className={styles.text} data-length={ayah.text_uthmani.length > 320 ? 'long' : ayah.text_uthmani.length > 160 ? 'medium' : undefined}>
          <div className={styles.arabic} lang="ar" dir="rtl">
            {letters.ok
              ? <AyahGlyphs text={ayah.text_uthmani} words={ayah.words} spoken={spoken} playingWord={playingWord} onPlayWord={playWord} />
              : <AyahWords html={ayah.text_uthmani} words={ayah.words} reciting={live} playingWord={playingWord} onPlayWord={playWord} />}
          </div>
          {ayah.translations?.map(item => (
            <p key={item.id} className={styles.translation} lang={translation.localLanguage}>{stripHtml(item.text)}</p>
          ))}
        </div>
      ) : (
        <div className={styles.pending} role={isError ? 'alert' : 'status'} data-error={isError || undefined}>
          {t(isError ? 'Не удалось загрузить аяты' : 'Загрузка аятов')}
          {isError && <button type="button" onClick={() => void refetch()}>{t('Повторить')}</button>}
        </div>
      )}
    </div>
  )
}
