/** Long enough to hold a thought, short enough not to lose the line on a phone. */
const PARAGRAPH = 420

/** The tafsir comes as one block of up to 30 000 characters. It is only divided between sentences, no text is changed. */
export const splitParagraphs = (text: string) => {
  const paragraphs: string[] = []
  let current = ''
  // A sentence ends before a space and a capital letter, a quotation or a bracket.
  for (const sentence of text.trim().split(/([.!?…][»")\]]*)\s+(?=[«"([]?[А-ЯЁA-Z])/)) {
    if (/^[.!?…][»")\]]*$/.test(sentence)) {
      current += sentence
      if (current.length >= PARAGRAPH) {
        paragraphs.push(current)
        current = ''
      }
    } else {
      current += (current && ' ') + sentence
    }
  }
  if (current) paragraphs.push(current)
  return paragraphs
}
