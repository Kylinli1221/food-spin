let loading: Promise<void> | null = null

/** Dynamically inserts the AdSense script for the given client id. */
export function loadAdScript(client: string): Promise<void> {
  const w = window as any
  if (w.adsbygoogle) {
    return Promise.resolve()
  }
  if (loading) {
    return loading
  }
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
    script.async = true
    script.crossOrigin = 'anonymous'
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      reject(new Error('adsbygoogle.js failed to load'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/** Pushes one ad render request; safe to call even if the script failed. */
export function pushAd(): void {
  try {
    const w = window as any
    ;(w.adsbygoogle = w.adsbygoogle || []).push({})
  } catch {
    /* ignore */
  }
}
