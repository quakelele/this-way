import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Location } from 'entities/PrayerTimes/model/types'
import { methods, recommendedMethod } from 'entities/LocationSetting/lib/methods'
import { cityName, guessPlace, roundPoint } from 'entities/LocationSetting/lib/places'

export const LOCATION_STORAGE_KEY = 'prayer_location'

export interface PrayerLocation extends Location {
  method: number
  /** The user picked the method, so it must not follow the country. */
  methodChosen: boolean
  /** Asr by the Hanafi school begins later. */
  hanafiAsr: boolean
  /** Only a guess by the time zone: the real place is not known yet. */
  isGuess: boolean
  verifiedAt: number
}

function restoreLocation(): PrayerLocation | null {
  try {
    const data = JSON.parse(localStorage.getItem(LOCATION_STORAGE_KEY) ?? 'null')
    if (!data || !Number.isFinite(data.lat) || !Number.isFinite(data.lng) ||
        Math.abs(data.lat) > 90 || Math.abs(data.lng) > 180 ||
        typeof data.city !== 'string' || typeof data.timezone !== 'string' ||
        typeof data.isAuto !== 'boolean') return null

    // Entries saved before `methodChosen` existed: anything but the old default was picked by hand.
    const known = methods.some(({ value }) => value === data.method)
    const methodChosen = known && (data.methodChosen ?? data.method !== 4)

    return {
      ...roundPoint(data),
      city: cityName(data.city, data),
      timezone: data.timezone,
      isAuto: data.isAuto,
      method: methodChosen ? data.method : recommendedMethod(data.timezone),
      methodChosen,
      hanafiAsr: data.hanafiAsr === true,
      isGuess: data.isGuess === true,
      verifiedAt: Number.isFinite(data.verifiedAt) ? data.verifiedAt : 0,
    }
  } catch {
    return null
  }
}

function guessLocation(): PrayerLocation | null {
  const place = guessPlace()
  return place && {
    ...place, isAuto: true, isGuess: true, verifiedAt: Date.now(),
    method: recommendedMethod(place.timezone), methodChosen: false, hanafiAsr: false,
  }
}

const initialState: { location: PrayerLocation | null } = { location: restoreLocation() ?? guessLocation() }

const locationFormSlice = createSlice({
  name: 'locationForm',
  initialState,
  reducers: {
    setPrayerLocation(state, action: PayloadAction<PrayerLocation>) {
      state.location = action.payload
    },
  },
})

export const { setPrayerLocation } = locationFormSlice.actions
export default locationFormSlice.reducer
