import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 15000,
})

let token: string | null = null

export function setToken(t: string | null) {
  token = t
}

type ReAuthHandler = () => Promise<void>
let reAuthHandler: ReAuthHandler | null = null

/** Registered by the auth store so the client can re-login on 401. */
export function setReAuthHandler(fn: ReAuthHandler) {
  reAuthHandler = fn
}

api.interceptors.request.use((config) => {
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<void> | null = null

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && original && !original._retry && reAuthHandler) {
      original._retry = true
      setToken(null)
      refreshing = refreshing ?? reAuthHandler().finally(() => {
        refreshing = null
      })
      await refreshing
      return api(original)
    }
    return Promise.reject(error)
  },
)
