<template>
  <div class="about-page">
    <div class="about-hero">
      <div class="about-logo">🍜</div>
      <h1 class="about-name">Food Spin</h1>
      <p class="about-slogan">{{ t('about.slogan') }}</p>
      <p class="about-version">{{ t('about.version') }} {{ version }}</p>
    </div>

    <div class="about-card">
      <h2 class="about-card-title">{{ t('about.ideaTitle') }}</h2>
      <p class="about-card-text">{{ t('about.ideaText') }}</p>
    </div>

    <div class="about-card">
      <h2 class="about-card-title">{{ t('about.contact') }}</h2>
      <a class="about-email" href="mailto:support@elintechnic">support@elintechnic</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import pkg from '../../package.json'

const { t } = useI18n()
const version = pkg.version
</script>

<style scoped>
.about-page {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.about-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 24px 16px 20px;
}

.about-logo {
  font-size: 56px;
}

.about-name {
  font-size: 24px;
  margin: 8px 0 4px;
  color: #b34700;
}

.about-slogan {
  margin: 0;
  font-size: 14px;
  color: #9b8578;
}

.about-version {
  margin: 8px 0 0;
  font-size: 12px;
  color: #c9b8ac;
}

.about-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(212, 74, 18, 0.08);
}

.about-card-title {
  font-size: 16px;
  margin: 0 0 8px;
  color: #b34700;
}

.about-card-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: #5f4b3f;
}

.about-email {
  font-size: 15px;
  color: #d44a12;
  text-decoration: none;
}
</style>
