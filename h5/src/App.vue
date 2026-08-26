<template>
  <div class="app-shell">
    <main class="app-main">
      <router-view />
    </main>
    <van-tabbar route safe-area-inset-bottom>
      <van-tabbar-item to="/explore" icon="location-o">{{ t('tab.explore') }}</van-tabbar-item>
      <van-tabbar-item to="/spin" icon="aim">{{ t('tab.spin') }}</van-tabbar-item>
      <van-tabbar-item to="/history" icon="clock-o">{{ t('tab.history') }}</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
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
</style>
