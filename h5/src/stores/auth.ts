import { defineStore } from 'pinia'
import { Preferences } from '@capacitor/preferences'
import { api, setToken, setReAuthHandler } from '../api/client'
import { track } from '../services/track'

const DEVICE_ID_KEY = 'deviceId'
const TOKEN_KEY = 'token'

function randomDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: null as string | null,
    user: null as Record<string, unknown> | null,
    deviceId: null as string | null,
    ready: false,
  }),
  actions: {
    async bootstrap() {
      setReAuthHandler(() => this.login())
      let deviceId = (await Preferences.get({ key: DEVICE_ID_KEY })).value
      if (!deviceId) {
        deviceId = randomDeviceId()
        await Preferences.set({ key: DEVICE_ID_KEY, value: deviceId })
      }
      this.deviceId = deviceId
      await this.login()
      this.ready = true
      track('app_open')
    },
    async login() {
      if (!this.deviceId) {
        throw new Error('deviceId not initialized')
      }
      const { data } = await api.post('/auth/anonymous', { deviceId: this.deviceId })
      this.token = data.token
      this.user = data.user ?? null
      setToken(data.token)
      await Preferences.set({ key: TOKEN_KEY, value: data.token })
    },
  },
})
