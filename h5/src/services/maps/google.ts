import type { LatLng } from '../../api/types'
import type { MapAdapter, MapMarker } from './types'

const SCRIPT_ID = 'google-maps-sdk'
const LOAD_TIMEOUT = 4000

function loadGoogleSdk(key: string): Promise<void> {
  const w = window as any
  if (w.google?.maps) {
    return Promise.resolve()
  }
  // window.google 不存在时，残留 script 标签说明上次加载失败或仍在加载；
  // 直接移除后走下方带超时的新建分支，避免等待一个永远不会触发事件的旧标签
  document.getElementById(SCRIPT_ID)?.remove()
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Google Maps SDK load timed out'))
    }, LOAD_TIMEOUT)
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}`
    script.async = true
    script.defer = true
    script.onload = () => {
      window.clearTimeout(timer)
      resolve()
    }
    script.onerror = () => {
      window.clearTimeout(timer)
      reject(new Error('Google Maps SDK failed to load'))
    }
    document.head.appendChild(script)
  })
}

export async function createGoogleAdapter(key: string): Promise<MapAdapter> {
  await loadGoogleSdk(key)
  let map: any = null
  let markers: any[] = []

  return {
    async mount(el: HTMLElement, center: LatLng) {
      const g = (window as any).google
      map = new g.maps.Map(el, {
        center: { lat: center.lat, lng: center.lng },
        zoom: 14,
        disableDefaultUI: true,
        zoomControl: true,
      })
    },
    setMarkers(list: MapMarker[]) {
      const g = (window as any).google
      markers.forEach((m) => m.setMap(null))
      markers = list.map(
        (m) =>
          new g.maps.Marker({
            position: { lat: m.lat, lng: m.lng },
            title: m.title,
            map,
          }),
      )
    },
    destroy() {
      markers.forEach((m) => m.setMap(null))
      markers = []
      map = null
    },
  }
}
