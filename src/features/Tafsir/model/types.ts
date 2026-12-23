/** What can be done with an ayah that has no buttons of its own. */
export interface AyahTools {
  bookmarked: boolean
  playing: boolean
  loading: boolean
  onPlay: () => void
  onBookmark: () => void
}
