import type { LatLng } from '../../api/types'

export interface MapMarker {
  lat: number
  lng: number
  title: string
}

export interface MapAdapter {
  mount(el: HTMLElement, center: LatLng): Promise<void>
  setMarkers(list: MapMarker[]): void
  destroy(): void
}
