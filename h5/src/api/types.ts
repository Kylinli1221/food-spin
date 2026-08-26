export interface LatLng {
  lat: number
  lng: number
}

export interface Restaurant {
  id: string
  name: string
  cuisine: string
  address: string
  lat: number
  lng: number
  rating?: number
  source: string
}

export interface NearbyResponse {
  restaurants: Restaurant[]
  source: string
}

export interface SpinRecord {
  id?: string
  cuisine: string
  mode?: string
  createdAt?: string
  created_at?: string
}

export interface AppConfig {
  ads: {
    enabled: boolean
    client: string
    slot: string
  }
  maps: {
    googleEnabled: boolean
  }
}
