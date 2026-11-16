<template>
  <div class="spin-page">
    <h1 class="page-title">{{ t('spin.title') }}</h1>

    <div class="wheel-wrap">
      <div class="wheel-pointer"></div>
      <div
        class="wheel"
        :style="wheelStyle"
        @transitionend="onTransitionEnd"
      >
        <svg viewBox="0 0 300 300" class="wheel-svg" :style="{ fontSize: labelSize + 'px' }">
          <g v-for="(s, i) in sectors" :key="i">
            <path :d="s.path" :fill="s.color" stroke="#fff7f0" stroke-width="2" />
            <text
              :x="s.labelX"
              :y="s.labelY"
              :transform="`rotate(${s.labelAngle} ${s.labelX} ${s.labelY})`"
              text-anchor="middle"
              dominant-baseline="middle"
              class="sector-label"
            >
              {{ s.text }}
            </text>
          </g>
        </svg>
      </div>
      <div class="wheel-hub"></div>
    </div>

    <van-button
      type="primary"
      round
      size="large"
      class="spin-button"
      :disabled="spinning || sectors.length === 0"
      :loading="spinning"
      @click="spin"
    >
      {{ spinning ? t('spin.spinning') : t('spin.spin') }}
    </van-button>

    <p v-if="sectors.length === 0" class="hint-text">{{ t('spin.noCuisines') }}</p>

    <transition name="pop">
      <div v-if="result" class="result-card">
        <div class="result-emoji">{{ resultEmoji }}</div>
        <div class="result-name">{{ resultLabel }}</div>
        <div class="result-sub">{{ t('spin.resultSub') }}</div>
        <div class="result-actions">
          <van-button type="primary" round block @click="onDineIn">{{ t('spin.dineIn') }}</van-button>
          <van-button plain type="primary" round block @click="onDelivery">{{ t('spin.delivery') }}</van-button>
          <van-button plain round block hairline color="#b34700" @click="spin">{{ t('spin.spinAgain') }}</van-button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRestaurantsStore } from '../stores/restaurants'
import { getCurrentLocation } from '../services/location'
import { track } from '../services/track'
import { openDineIn, openDelivery } from '../services/externalApps'
import { api } from '../api/client'
import { CATEGORIES, categoryMeta, categoryDisplayName } from '../utils/categories'
import type { LatLng } from '../api/types'

const { t } = useI18n()
const restaurants = useRestaurantsStore()

const SIZE = 300
const CX = SIZE / 2
const CY = SIZE / 2
const R = 146

interface Sector {
  /** Canonical English cuisine name — used for API payloads and external links. */
  name: string
  /** Fitted display text (emoji + label, truncated when space runs out). */
  text: string
  color: string
  path: string
  labelX: number
  labelY: number
  labelAngle: number
}

/** Point on the wheel; angle 0 points up and grows clockwise. */
function point(angleDeg: number, r: number): { x: number; y: number } {
  const a = (angleDeg * Math.PI) / 180
  return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) }
}

function sectorPath(startDeg: number, endDeg: number): string {
  const p0 = point(startDeg, R)
  const p1 = point(endDeg, R)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${CX} ${CY} L ${p0.x} ${p0.y} A ${R} ${R} 0 ${largeArc} 1 ${p1.x} ${p1.y} Z`
}

const cuisineNames = computed<string[]>(() => {
  const unique = [...new Set(restaurants.list.map((r) => r.cuisine))]
  if (unique.length > 0) return unique
  return CATEGORIES.slice(0, 8).map((c) => c.name)
})

/** Labels shrink as sectors multiply so narrow slices stay readable. */
function labelFontSize(count: number): number {
  if (count <= 6) return 13
  if (count <= 8) return 12
  if (count <= 12) return 10.5
  if (count <= 16) return 9.5
  return 8.5
}

/** Rough width of a glyph in em units (CJK / emoji are full-width). */
function charUnits(ch: string): number {
  if (/\s/.test(ch)) return 0.35
  if (ch.codePointAt(0)! > 0xffff || /[⺀-ヿ一-鿿豈-﫿！-｠￠-￦]/.test(ch)) return 1.1
  return 0.58
}

/** Truncate with an ellipsis so the text fits within `maxUnits` em. */
function fitLabel(text: string, maxUnits: number): string {
  let units = 0
  let out = ''
  for (const ch of text) {
    const u = charUnits(ch)
    if (units + u > maxUnits - 1) return out.trimEnd() + '…'
    units += u
    out += ch
  }
  return text
}

const labelSize = computed(() => labelFontSize(cuisineNames.value.length))

const sectors = computed<Sector[]>(() => {
  const names = cuisineNames.value
  if (names.length === 0) return []
  const step = 360 / names.length
  const fontSize = labelSize.value
  // Labels run radially along each sector's bisector; the usable length is the
  // space between the hub and the rim, centered on the label anchor point.
  const labelR = R * 0.6
  const maxLen = Math.min(R - 8 - labelR, labelR - 26) * 2
  const maxUnits = maxLen / fontSize
  return names.map((name, i) => {
    const meta = categoryMeta(name)
    const mid = i * step + step / 2
    const labelPos = point(mid, labelR)
    // Keep text upright: reads outward on the right half, inward on the left.
    const flip = mid > 90 && mid < 270
    return {
      name: meta.name,
      text: fitLabel(`${meta.emoji} ${categoryDisplayName(name)}`, maxUnits),
      color: meta.color,
      path: sectorPath(i * step, (i + 1) * step),
      labelX: labelPos.x,
      labelY: labelPos.y,
      labelAngle: flip ? mid + 90 : mid - 90,
    }
  })
})

const rotation = ref(0)
const spinning = ref(false)
const result = ref<string | null>(null)
const resultEmoji = ref('🍽️')
let pendingIndex = -1
let location: LatLng | null = null

const resultLabel = computed(() =>
  result.value ? categoryDisplayName(result.value) : '',
)

const wheelStyle = computed(() => ({
  transform: `rotate(${rotation.value}deg)`,
  transition: spinning.value ? 'transform 4s cubic-bezier(0.15, 0.9, 0.25, 1)' : 'none',
}))

function randomIndex(max: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] % max
}

function spin() {
  if (spinning.value || sectors.value.length === 0) return
  result.value = null
  const count = sectors.value.length
  pendingIndex = randomIndex(count)
  const step = 360 / count
  // Land the chosen sector's center on the top pointer, after 5 extra turns.
  const target = 360 * 5 + (360 - (pendingIndex * step + step / 2))
  rotation.value += target
  spinning.value = true
}

async function onTransitionEnd() {
  if (!spinning.value || pendingIndex < 0) return
  spinning.value = false
  const cuisine = sectors.value[pendingIndex]?.name
  pendingIndex = -1
  if (!cuisine) return
  result.value = cuisine
  resultEmoji.value = categoryMeta(cuisine).emoji
  track('spin', { cuisine })
  try {
    await api.post('/spins', { cuisine })
  } catch (e) {
    // The result is already shown; a failed record is not fatal.
    console.error('Failed to save spin record:', e)
  }
}

function onDineIn() {
  if (!result.value) return
  openDineIn(result.value, location?.lat ?? 37.7749, location?.lng ?? -122.4194)
}

function onDelivery() {
  if (!result.value) return
  openDelivery(result.value)
}

onMounted(async () => {
  location = await getCurrentLocation()
  if (restaurants.list.length === 0) {
    try {
      await restaurants.fetchNearby(location, 2000)
    } catch {
      // Fall back to the default sectors; the wheel still works.
    }
  }
})
</script>

<style scoped>
.spin-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  padding: 16px 20px 32px;
  overflow-y: auto;
}

.page-title {
  font-size: 20px;
  margin: 8px 0 16px;
  color: #b34700;
}

.wheel-wrap {
  position: relative;
  width: min(82vw, 320px);
  aspect-ratio: 1;
}

.wheel-pointer {
  position: absolute;
  top: -6px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 12px solid transparent;
  border-right: 12px solid transparent;
  border-top: 18px solid #d44a12;
  z-index: 2;
  filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.2));
}

.wheel {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  box-shadow: 0 6px 18px rgba(180, 80, 20, 0.25);
  will-change: transform;
}

.wheel-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.sector-label {
  fill: #ffffff;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  pointer-events: none;
}

.wheel-hub {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ffd9c2, #ff6b35);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
  z-index: 1;
}

.spin-button {
  margin-top: 24px;
  width: min(60vw, 220px);
  letter-spacing: 2px;
}

.hint-text {
  margin-top: 12px;
  font-size: 13px;
  color: #9b8578;
  text-align: center;
}

.result-card {
  margin-top: 24px;
  width: 100%;
  max-width: 320px;
  background: #ffffff;
  border-radius: 16px;
  padding: 20px 16px;
  text-align: center;
  box-shadow: 0 8px 24px rgba(212, 74, 18, 0.18);
}

.result-emoji {
  font-size: 48px;
}

.result-name {
  font-size: 22px;
  font-weight: 700;
  color: #d44a12;
  margin-top: 4px;
}

.result-sub {
  font-size: 13px;
  color: #9b8578;
  margin-top: 4px;
}

.result-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.pop-enter-active {
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pop-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(16px);
}
</style>
