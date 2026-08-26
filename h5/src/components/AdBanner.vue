<template>
  <div v-if="enabled" class="ad-banner">
    <ins
      class="adsbygoogle"
      style="display: block"
      :data-ad-client="client"
      :data-ad-slot="slot"
      data-ad-format="auto"
      data-full-width-responsive="true"
    ></ins>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { api } from '../api/client'
import type { AppConfig } from '../api/types'
import { loadAdScript, pushAd } from '../services/ads/googleAd'
import { track } from '../services/track'

const enabled = ref(false)
const client = ref('')
const slot = ref('')

onMounted(async () => {
  try {
    const { data } = await api.get<AppConfig>('/config')
    if (!data?.ads?.enabled) {
      return
    }
    client.value = data.ads.client
    slot.value = data.ads.slot
    await loadAdScript(client.value)
    enabled.value = true
    await nextTick()
    pushAd()
    track('ad_impression')
  } catch {
    // Ads are optional: render nothing on any failure.
  }
})
</script>

<style scoped>
.ad-banner {
  width: 100%;
  overflow: hidden;
}
</style>
