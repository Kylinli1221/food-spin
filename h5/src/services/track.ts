import { api } from '../api/client'

export type TrackType =
  | 'app_open'
  | 'explore_view'
  | 'spin'
  | 'dining_mode_click'
  | 'ad_impression'

/** Fire-and-forget analytics; failures are swallowed on purpose. */
export function track(type: TrackType, payload?: Record<string, unknown>): void {
  api.post('/track', { type, payload }).catch(() => {
    /* ignore */
  })
}
