import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Location } from 'entities/PrayerTimes/model/types'

export const LOCATION_STORAGE_KEY = 'prayer_location'
export const DEFAULT_METHOD = 4

export interface PrayerLocation extends Location {
  method: number
  verifiedAt: number
}

function restoreLocation(): PrayerLocation | null {
  try {
    const data = JSON.parse(localStorage.getItem(LOCATION_STORAGE_KEY) ?? 'null')
    if (!data || !Number.isFinite(data.lat) || !Number.isFinite(data.lng) ||
        Math.abs(data.lat) > 90 || Math.abs(data.lng) > 180 ||
        typeof data.city !== 'string' || typeof data.timezone !== 'string' ||
        typeof data.isAuto !== 'boolean') return null

    return {
      lat: data.lat,
      lng: data.lng,
      city: data.city,
      timezone: data.timezone,
      isAuto: data.isAuto,
      method: [2, 3, 4].includes(data.method) ? data.method : DEFAULT_METHOD,
      verifiedAt: Number.isFinite(data.verifiedAt) ? data.verifiedAt : 0,
    }
  } catch {
    return null
  }
}

const initialState: { location: PrayerLocation | null } = { location: restoreLocation() }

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
