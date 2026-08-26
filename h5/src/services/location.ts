import { Geolocation } from '@capacitor/geolocation'
import type { LatLng } from '../api/types'

/** San Francisco — used when every geolocation source fails. */
const DEFAULT_LOCATION: LatLng = { lat: 37.7749, lng: -122.4194 }

/**
 * Tries Capacitor Geolocation, then the web API.
 * Returns null when both fail (no default applied) — useful for region detection.
 */
export async function getRawLocation(): Promise<LatLng | null> {
  try {
    const pos = await Geolocation.getCurrentPosition({ timeout: 5000 })
    return { lat: pos.coords.latitude, lng: pos.coords.longitude }
  } catch {
    // fall through to the web API
  }

  try {
    const pos = await new Promise<globalThis.GeolocationPosition>((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('navigator.geolocation unavailable'))
        return
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
    })
    return { lat: pos.coords.latitude, lng: pos.coords.longitude }
  } catch {
    return null
  }
}

/** Same as getRawLocation, but falls back to a default location. */
export async function getCurrentLocation(): Promise<LatLng> {
  return (await getRawLocation()) ?? DEFAULT_LOCATION
}
