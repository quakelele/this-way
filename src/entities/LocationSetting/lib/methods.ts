export const methods = [
  { label: 'Umm Al-Qura University, Makkah', value: 4 },
  { label: 'Islamic Society of North America (ISNA)', value: 2 },
  { label: 'Muslim World League', value: 3 },
  { label: 'Diyanet (Türkiye)', value: 13 },
]

/** The method used until the user picks one: Turkey follows the timetable of Diyanet. */
export const recommendedMethod = (timezone?: string) =>
  timezone && ['Europe/Istanbul', 'Asia/Istanbul', 'Turkey'].includes(timezone) ? 13 : 4
