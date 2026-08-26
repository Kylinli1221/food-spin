import { i18n } from '../../i18n'
import type { MapAdapter, MapMarker } from './types'

export type { MapAdapter, MapMarker }

/**
 * Renders a pure-CSS placeholder so every page stays functional
 * when no map key is configured. Markers are shown as a text list.
 */
function createPlaceholderAdapter(): MapAdapter {
  let container: HTMLElement | null = null
  let listEl: HTMLElement | null = null

  return {
    async mount(el: HTMLElement) {
      container = el
      el.innerHTML = ''
      el.style.position = 'relative'
      el.style.overflow = 'hidden'
      el.style.backgroundColor = '#fdf0e4'
      el.style.backgroundImage =
        'linear-gradient(#f3ddc4 1px, transparent 1px), linear-gradient(90deg, #f3ddc4 1px, transparent 1px)'
      el.style.backgroundSize = '24px 24px'

      const message = document.createElement('div')
      message.textContent = i18n.global.t('explore.mapUnavailable')
      message.style.cssText =
        'position:absolute;top:12px;left:50%;transform:translateX(-50%);' +
        'padding:4px 12px;background:rgba(255,255,255,0.9);border-radius:12px;' +
        'font-size:12px;color:#a15c1f;white-space:nowrap;'
      el.appendChild(message)

      listEl = document.createElement('div')
      listEl.style.cssText =
        'position:absolute;left:12px;right:12px;bottom:12px;max-height:60%;overflow-y:auto;' +
        'display:flex;flex-direction:column;gap:4px;'
      el.appendChild(listEl)
    },
    setMarkers(list: MapMarker[]) {
      if (!listEl) return
      listEl.innerHTML = ''
      list.forEach((m) => {
        const item = document.createElement('div')
        item.textContent = `📍 ${m.title}`
        item.style.cssText =
          'padding:4px 10px;background:rgba(255,255,255,0.92);border-radius:8px;' +
          'font-size:12px;color:#5d3a1a;box-shadow:0 1px 3px rgba(0,0,0,0.08);'
        listEl!.appendChild(item)
      })
    },
    destroy() {
      if (container) {
        container.innerHTML = ''
        container.removeAttribute('style')
      }
      container = null
      listEl = null
    },
  }
}

/**
 * Creates a Google Maps adapter when `VITE_GOOGLE_MAP_KEY` is configured;
 * otherwise falls back to the placeholder.
 */
export async function createMapAdapter(): Promise<MapAdapter> {
  const googleKey = import.meta.env.VITE_GOOGLE_MAP_KEY
  if (googleKey) {
    try {
      const { createGoogleAdapter } = await import('./google')
      return await createGoogleAdapter(googleKey)
    } catch (e) {
      console.warn('Google Maps unavailable, falling back to placeholder:', e)
    }
  }
  return createPlaceholderAdapter()
}
