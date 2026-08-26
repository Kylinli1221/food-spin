import { track } from './track'

function isNativePlatform(): boolean {
  return Boolean((window as any).Capacitor?.isNativePlatform?.())
}

/** Dine In → Yelp app (native scheme) with web fallback. */
export function openDineIn(cuisine: string, lat: number, lng: number): void {
  track('dining_mode_click', { cuisine, mode: 'dine_in' })
  const webUrl = `https://www.yelp.com/search?find_desc=${encodeURIComponent(cuisine)}&find_loc=${lat},${lng}`

  if (!isNativePlatform()) {
    window.open(webUrl, '_blank')
    return
  }

  const timer = window.setTimeout(() => {
    window.open(webUrl, '_blank')
  }, 800)
  window.addEventListener('pagehide', () => window.clearTimeout(timer), { once: true })
  window.location.href = `yelp:///search?terms=${encodeURIComponent(cuisine)}`
}

/** Delivery → DoorDash web search. */
export function openDelivery(cuisine: string): void {
  track('dining_mode_click', { cuisine, mode: 'delivery' })
  window.open(`https://www.doordash.com/search/store/${encodeURIComponent(cuisine)}/`, '_blank')
}
