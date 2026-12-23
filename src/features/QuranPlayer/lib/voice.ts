/** Loudness of a recording: a value from 0 to 1 for every 20 ms. */
export type Voice = Float32Array

export const VOICE_RATE = 50
const SAMPLE_RATE = 22050
const KEEP = 6

const cache = new Map<string, Promise<Voice>>()

const measure = async (url: string): Promise<Voice> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Audio is not available')
  // An offline context makes no sound and does not touch the player.
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE)
  const samples = (await context.decodeAudioData(await response.arrayBuffer())).getChannelData(0)
  const step = SAMPLE_RATE / VOICE_RATE
  const voice = new Float32Array(Math.ceil(samples.length / step))
  let loudest = 0
  for (let index = 0; index < voice.length; index++) {
    const end = Math.min(samples.length, (index + 1) * step)
    let sum = 0
    for (let sample = index * step; sample < end; sample++) sum += samples[sample] ** 2
    voice[index] = Math.sqrt(sum / step)
    loudest = Math.max(loudest, voice[index])
  }
  return loudest ? voice.map(value => value / loudest) : voice
}

/** Fails for the servers that do not let a page read their sound. */
export const loadVoice = (url: string) => {
  const known = cache.get(url)
  if (known) return known
  const voice = measure(url)
  cache.set(url, voice)
  voice.catch(() => cache.delete(url))
  if (cache.size > KEEP) cache.delete(cache.keys().next().value!)
  return voice
}

/** A likeness of the voice made of the time of the words, until the real one is known or instead of it. */
export const voiceOfWords = (words: { start: number; end: number }[]): Voice => {
  // Nothing is known about the voice: an even line.
  if (!words.length) return new Float32Array(1)
  const end = Math.max(1000, ...words.map(word => word.end))
  const voice = new Float32Array(Math.ceil(end / 1000 * VOICE_RATE)).fill(0.08)
  words.forEach((word, number) => {
    const from = Math.floor(word.start / 1000 * VOICE_RATE)
    const length = Math.max(1, Math.floor((word.end - word.start) / 1000 * VOICE_RATE))
    for (let index = 0; index < length && from + index < voice.length; index++) {
      const part = index / length
      const tremble = 0.85 + 0.15 * Math.sin(index * 0.9 + number)
      voice[from + index] = (0.6 + 0.3 * Math.sin(number * 2.4)) * Math.sin(Math.PI * Math.sqrt(part * 0.92 + 0.04)) * tremble
    }
  })
  return voice
}
