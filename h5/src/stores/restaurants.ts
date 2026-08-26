import { defineStore } from 'pinia'
import { api } from '../api/client'
import type { LatLng, NearbyResponse, Restaurant } from '../api/types'

/** Shared nearby-restaurant cache between the Explore and Spin pages. */
export const useRestaurantsStore = defineStore('restaurants', {
  state: () => ({
    list: [] as Restaurant[],
    source: '',
  }),
  actions: {
    async fetchNearby(center: LatLng, radius: number) {
      const { data } = await api.get<NearbyResponse>('/restaurants/nearby', {
        params: { lat: center.lat, lng: center.lng, radius },
      })
      this.list = data.restaurants ?? []
      this.source = data.source ?? ''
    },
  },
})
