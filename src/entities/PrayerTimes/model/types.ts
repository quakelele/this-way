import { LucideIcon } from 'lucide-react';
import { Dayjs } from 'dayjs';

/** The prayers of one day, each as an ISO date with the offset of its place. */
export interface DayTimings {
  Fajr: string
  Sunrise: string
  Dhuhr: string
  Asr: string
  Maghrib: string
  Isha: string
}

/** Days by their date, YYYY-MM-DD. */
export type PrayerMonth = Record<string, DayTimings | undefined>

export interface AladhanMonthResponse {
  code: number
  data: { date?: { gregorian?: { date?: string } }; timings?: DayTimings }[]
}

export interface PrayerMonthQuery {
  /** YYYY-MM */
  month: string
  latitude: number
  longitude: number
  method: number
  hanafiAsr: boolean
  timezone: string
}

export interface TodayPrayerTime {
  key: string;
  prayer: string;
  time: string;
  isBanner: boolean
  bannerText: string
}


export interface Prayer {
  key: string;
  prayer: string;
  time: string; // Формат "HH:mm"
}

export interface NextPrayer extends Prayer {
  diff: number;
  remaining: string;
  duration?: string;
}

export interface PrayerIcon {
  icon: LucideIcon;
  label: string;
}

export interface Location {
  city: string;
  lat: number;
  lng: number;
  timezone: string;
  isAuto: boolean;
}

export interface PrayerTimesProps {
  currentTime: Dayjs;
  todayPrayerTimes: Prayer[];
  todayFetching: boolean;
  nextPrayer: NextPrayer | null;
  currentPrayer: string | null;
  timezone: string;
  location: Location | null;
}
