/** The page each juz begins on, checked with quran.com by the first word of the juz. */
export const JUZ_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282,
  302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
]

/** The juz that has begun by the end of the page. */
export const juzOfPage = (page: number) => JUZ_PAGES.filter(start => start <= page).length
