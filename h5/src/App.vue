<template>
  <div class="app-shell">
    <main class="app-main">
      <router-view />
    </main>
    <van-tabbar route safe-area-inset-bottom>
      <van-tabbar-item to="/explore" icon="location-o">{{ t('tab.explore') }}</van-tabbar-item>
      <van-tabbar-item to="/spin" icon="aim">{{ t('tab.spin') }}</van-tabbar-item>
      <van-tabbar-item to="/history" icon="clock-o">{{ t('tab.history') }}</van-tabbar-item>
      <van-tabbar-item to="/about" icon="info-o">{{ t('tab.about') }}</van-tabbar-item>
    </van-tabbar>
    <button class="lang-switch" type="button" @click="toggleLocale">
      {{ locale === 'zh-CN' ? 'EN' : '中' }}
    </button>
    <AdBanner />
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AdBanner from './components/AdBanner.vue'
import { currentLocale, setLocale } from './i18n'

const { t, locale } = useI18n()

function toggleLocale() {
  const next = currentLocale() === 'zh-CN' ? 'en-US' : 'zh-CN'
  void setLocale(next)
}
</script>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #fff7f0;
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding-top: env(safe-area-inset-top);
  overflow: hidden;
}

.lang-switch {
  position: fixed;
  top: calc(env(safe-area-inset-top) + 8px);
  right: 12px;
  z-index: 100;
  min-width: 40px;
  height: 28px;
  padding: 0 8px;
  border: none;
  border-radius: 14px;
  background: #ff8c42;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(255, 140, 66, 0.4);
}
</style>
