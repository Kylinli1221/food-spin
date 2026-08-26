<template>
  <div class="history-page">
    <h1 class="page-title">{{ t('history.title') }}</h1>

    <div v-if="loading" class="state-box">
      <van-loading color="#ff6b35" size="32">{{ t('history.loading') }}</van-loading>
    </div>

    <div v-else-if="error" class="state-box">
      <p class="error-text">{{ t('history.error') }}</p>
      <van-button type="primary" round size="small" @click="load">{{ t('history.retry') }}</van-button>
    </div>

    <van-empty v-else-if="records.length === 0" :description="t('history.empty')" />

    <van-list v-else :finished="true" :finished-text="t('history.finished')">
      <div v-for="(r, i) in records" :key="r.id ?? i" class="record-item">
        <span class="record-emoji">{{ categoryMeta(r.cuisine).emoji }}</span>
        <div class="record-info">
          <div class="record-cuisine">{{ displayName(r.cuisine) }}</div>
          <div class="record-time">{{ formatTime(r) }}</div>
        </div>
        <span v-if="r.mode" class="record-mode">{{ r.mode }}</span>
      </div>
    </van-list>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../api/client'
import type { SpinRecord } from '../api/types'
import { categoryMeta, categoryDisplayName } from '../utils/categories'

const { t } = useI18n()

const records = ref<SpinRecord[]>([])
const loading = ref(false)
const error = ref(false)

const displayName = (cuisine: string) => categoryDisplayName(cuisine)

function formatTime(r: SpinRecord): string {
  const raw = r.createdAt ?? r.created_at
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return String(raw)
  return d.toLocaleString('zh-CN')
}

async function load() {
  loading.value = true
  error.value = false
  try {
    const { data } = await api.get('/spins/mine')
    records.value = Array.isArray(data) ? data : (data?.spins ?? [])
  } catch (e) {
    console.error(e)
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.history-page {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.page-title {
  font-size: 20px;
  margin: 8px 0 16px;
  color: #b34700;
}

.state-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 16px;
}

.error-text {
  margin: 0;
  color: #c0392b;
  font-size: 14px;
  text-align: center;
}

.record-item {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 10px;
  box-shadow: 0 2px 8px rgba(212, 74, 18, 0.08);
}

.record-emoji {
  font-size: 26px;
}

.record-info {
  flex: 1;
}

.record-cuisine {
  font-size: 15px;
  font-weight: 600;
}

.record-time {
  font-size: 12px;
  color: #9b8578;
  margin-top: 2px;
}

.record-mode {
  font-size: 12px;
  color: #d44a12;
  background: #ffe1d2;
  border-radius: 10px;
  padding: 2px 10px;
  text-transform: capitalize;
}
</style>
