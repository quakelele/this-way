export const methods = [
  { label: 'Umm Al-Qura University, Makkah', value: 4 },
  { label: 'Islamic Society of North America (ISNA)', value: 2 },
  { label: 'Muslim World League', value: 3 },
  { label: 'Diyanet (Türkiye)', value: 13 },
  { label: 'Духовное управление мусульман РФ', value: 14 },
]

const TURKEY = ['Europe/Istanbul', 'Asia/Istanbul', 'Turkey']
const RUSSIA = [
  'Europe/Kaliningrad', 'Europe/Moscow', 'Europe/Kirov', 'Europe/Volgograd', 'Europe/Astrakhan', 'Europe/Saratov',
  'Europe/Ulyanovsk', 'Europe/Samara', 'Asia/Yekaterinburg', 'Asia/Omsk', 'Asia/Novosibirsk', 'Asia/Barnaul',
  'Asia/Tomsk', 'Asia/Novokuznetsk', 'Asia/Krasnoyarsk', 'Asia/Irkutsk', 'Asia/Chita', 'Asia/Yakutsk', 'Asia/Khandyga',
  'Asia/Vladivostok', 'Asia/Ust-Nera', 'Asia/Magadan', 'Asia/Sakhalin', 'Asia/Srednekolymsk', 'Asia/Kamchatka',
  'Asia/Anadyr',
]

/** The method used until the user picks one: Turkey and Russia have timetables of their own, the rest follows Makkah. */
export const recommendedMethod = (timezone = '') =>
  TURKEY.includes(timezone) ? 13 : RUSSIA.includes(timezone) ? 14 : 4
