<template>
  <div class="explore-page">
    <div class="filter-bar">
      <van-dropdown-menu active-color="#ff6b35" class="filter-dropdown">
        <van-dropdown-item v-model="radius" :options="radiusOptions" @change="load" />
      </van-dropdown-menu>
    </div>

    <div ref="mapEl" class="map-area"></div>

    <div class="list-area">
      <div v-if="loading" class="state-box">
        <van-loading color="#ff6b35" size="32">{{ t('explore.loading') }}</van-loading>
      </div>

      <div v-else-if="error" class="state-box">
        <p class="error-text">{{ t('explore.error') }}</p>
        <van-button type="primary" round size="small" @click="load">{{ t('explore.retry') }}</van-button>
      </div>

      <van-empty
        v-else-if="restaurants.list.length === 0"
        :description="t('explore.empty')"
      />

      <van-collapse v-else v-model="activeGroups">
        <van-collapse-item
          v-for="group in grouped"
          :key="group.cuisine"
          :name="group.cuisine"
        >
          <template #title>
            <span class="group-title">
              <span class="group-emoji">{{ group.emoji }}</span>
              {{ displayName(group.cuisine) }}
              <span class="group-count">{{ group.items.length }}</span>
            </span>
          </template>
          <div v-for="r in group.items" :key="r.id" class="restaurant-item">
            <div class="restaurant-info">
              <div class="restaurant-name">{{ r.name }}</div>
              <div class="restaurant-address">{{ r.address }}</div>
            </div>
            <div v-if="r.rating != null" class="restaurant-rating">★ {{ r.rating.toFixed(1) }}</div>
          </div>
        </van-collapse-item>
      </van-collapse>
    </div>

    <AdBanner />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AdBanner from '../components/AdBanner.vue'
import { useRestaurantsStore } from '../stores/restaurants'
import { getCurrentLocation } from '../services/location'
import { createMapAdapter, type MapAdapter } from '../services/maps'
import { track } from '../services/track'
import { categoryMeta, categoryDisplayName } from '../utils/categories'
import type { LatLng, Restaurant } from '../api/types'

const { t } = useI18n()
const restaurants = useRestaurantsStore()

const RADIUS_OPTIONS = [
  { km: '0.5', value: 500 },
  { km: '1', value: 1000 },
  { km: '2', value: 2000 },
  { km: '5', value: 5000 },
]

const radiusOptions = computed(() =>
  RADIUS_OPTIONS.map((o) => ({ text: t('explore.within', { km: o.km }), value: o.value })),
)

const radius = ref(1000)
const loading = ref(false)
const error = ref(false)
const activeGroups = ref<string[]>([])
const mapEl = ref<HTMLElement | null>(null)

let adapter: MapAdapter | null = null
let center: LatLng | null = null

const displayName = (cuisine: string) => categoryDisplayName(cuisine)

const grouped = computed(() => {
  const groups = new Map<string, Restaurant[]>()
  for (const r of restaurants.list) {
    const items = groups.get(r.cuisine)
    if (items) {
      items.push(r)
    } else {
      groups.set(r.cuisine, [r])
    }
  }
  return Array.from(groups.entries())
    .map(([cuisine, items]) => ({
      cuisine,
      emoji: categoryMeta(cuisine).emoji,
      items,
    }))
    .sort((a, b) => b.items.length - a.items.length)
})

async function ensureMap() {
  if (!mapEl.value || !center) return
  if (!adapter) {
    adapter = await createMapAdapter()
    await adapter.mount(mapEl.value, center)
  }
  adapter.setMarkers(
    restaurants.list.map((r) => ({ lat: r.lat, lng: r.lng, title: r.name })),
  )
}

async function load() {
  loading.value = true
  error.value = false
  try {
    if (!center) {
      center = await getCurrentLocation()
    }
    await restaurants.fetchNearby(center, radius.value)
    await ensureMap()
    activeGroups.value = grouped.value.map((g) => g.cuisine)
  } catch (e) {
    console.error(e)
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  track('explore_view')
  load()
})

onBeforeUnmount(() => {
  adapter?.destroy()
  adapter = null
})
</script>

<style scoped>
.explore-page {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.filter-bar {
  display: flex;
  align-items: stretch;
  flex-shrink: 0;
}

.filter-dropdown {
  flex: 1;
}

.map-area {
  height: 240px;
  flex-shrink: 0;
}

.list-area {
  flex: 1;
  overflow-y: auto;
}

.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 16px;
}

.error-text {
  margin: 0;
  color: #c0392b;
  font-size: 14px;
  text-align: center;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.group-emoji {
  font-size: 18px;
}

.group-count {
  background: #ffe1d2;
  color: #d44a12;
  border-radius: 10px;
  padding: 0 8px;
  font-size: 12px;
}

.restaurant-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f7e8dc;
}

.restaurant-item:last-child {
  border-bottom: none;
}

.restaurant-name {
  font-size: 14px;
  font-weight: 500;
}

.restaurant-address {
  font-size: 12px;
  color: #9b8578;
  margin-top: 2px;
}

.restaurant-rating {
  color: #e67e22;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  margin-left: 12px;
}
</style>
