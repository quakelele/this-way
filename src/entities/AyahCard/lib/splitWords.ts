const HAS_LETTER = /[\u0621-\u064A\u0671-\u06D3]/
const END_MARK = /<span class="?end"?>.*?<\/span>/

const letters = (text: string) => text.normalize('NFD').replace(/<[^>]+>|[^\u0628-\u063A\u0641-\u0648]/g, '')

function align(parts: string[], texts: string[]) {
  if (parts.length === texts.length) return parts
  const rest = [...parts]
  return texts.map(text => {
    let word = rest.shift() ?? ''
    while (rest.length && letters(word).length < letters(text).length) word += ` ${rest.shift()}`
    return word
  })
}

/**
 * Splits the HTML of a verse into words, so that every word can be played.
 * Pause signs stand between spaces in the text, but they belong to the word next to them.
 * `texts` are the words that have audio: a few of them are written with a space inside.
 * A tajweed tag that covers two words is closed after the first one and opened again.
 */
export function splitWords(html: string, texts: string[]) {
  const words: string[] = []
  const openTags: string[] = []
  let word = ''

  const finishWord = () => {
    const closing = openTags.map(tag => `</${/^<(\w+)/.exec(tag)?.[1]}>`).reverse().join('')
    if (word.replace(/<[^>]+>/g, '')) words.push(word + closing)
    word = openTags.join('')
  }

  for (const [token] of html.replace(END_MARK, '').matchAll(/<[^>]+>|\s+|[^<\s]+/g)) {
    if (/^\s/.test(token)) {
      finishWord()
      continue
    }
    if (token.startsWith('</')) openTags.pop()
    else if (token.startsWith('<')) openTags.push(token)
    word += token
  }
  finishWord()

  const result: string[] = []
  let prefix = ''
  for (const item of words) {
    if (HAS_LETTER.test(item.replace(/<[^>]+>/g, ''))) {
      result.push(prefix + item)
      prefix = ''
    } else if (result.length) {
      result[result.length - 1] += ` ${item}`
    } else {
      prefix += `${item} `
    }
  }
  return { words: align(result, texts), end: END_MARK.exec(html)?.[0] }
}
