import { CloudSun, Haze, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export const PRAYER_ICONS: Record<string, LucideIcon | undefined> = {
  Fajr: Haze, Sunrise, Dhuhr: Sun, Asr: CloudSun, Maghrib: Sunset, Isha: MoonStar,
}
