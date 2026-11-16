import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Vant from 'vant'
import 'vant/lib/index.css'
import App from './App.vue'
import router from './router'
import { i18n, initLocale } from './i18n'
import { useAuthStore } from './stores/auth'
import './style.css'

async function start() {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.use(router)
  app.use(Vant)
  app.use(i18n)
  await initLocale()

  const auth = useAuthStore(pinia)
  try {
    await auth.bootstrap()
  } catch (e) {
    // App stays usable (pages show their own retry UI) even if the backend is down.
    console.error('Auth bootstrap failed:', e)
  }

  app.mount('#app')
}

start()
