<template>
  <div
    ref="cardRef"
    class="stats-card"
    :class="[`stats-card--${color}`, { 'stats-card--visible': isVisible }]"
    :style="{
      '--card-glow-color': colorStyle.text,
      '--stagger-delay': `${staggerIndex * 100}ms`,
      '--stat-color': colorStyle.text,
    }"
  >
    <div class="stats-card__inner">
      <div class="stats-card__header">
        <div class="stats-card__icon" :style="iconStyle">
          <span v-if="iconKey" class="stats-card__emoji">{{ iconKey }}</span>
        </div>
        <span class="stats-card__label">{{ label }}</span>
      </div>
      <div class="stats-card__value">
        <template v-if="textValue">{{ textValue }}</template>
        <animated-counter
          v-else
          :target="numValue"
          :duration="1200"
          :decimals="decimals"
          :prefix="prefix"
          :suffix="suffix"
          :compact="compact"
        />
      </div>
      <div v-if="subtitle" class="stats-card__subtitle">{{ subtitle }}</div>
      <div v-if="sparkData && sparkData.length > 1" class="stats-card__sparkline">
        <sparkline :data="sparkData" :width="80" :height="24" :color="colorStyle.text" :stroke-width="1.5" />
      </div>
      <div v-if="progress" class="stats-card__progress">
        <div class="stats-card__progress-bar">
          <div class="stats-card__progress-fill" :style="progressFillStyle" />
        </div>
        <span class="stats-card__progress-text">{{ formatNum(progress.current) }} / {{ formatNum(progress.total) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useAppStore } from '@/stores/app'
import AnimatedCounter from './AnimatedCounter.vue'
import Sparkline from './Sparkline.vue'

const props = withDefaults(defineProps<{
  icon?: any
  iconKey?: string
  label: string
  value: number
  textValue?: string
  subtitle?: string
  sparkData?: number[]
  progress?: { current: number; total: number } | null
  color?: string
  decimals?: number
  prefix?: string
  suffix?: string
  staggerIndex?: number
  compact?: boolean
}>(), {
  iconKey: '',
  color: 'primary',
  decimals: 0,
  prefix: '',
  suffix: '',
  staggerIndex: 0,
  compact: false,
  progress: null,
})

const appStore = useAppStore()
const cardRef = ref<HTMLElement | null>(null)
const isVisible = ref(false)

const numValue = computed(() => {
  if (props.value == null) return 0
  const n = Number(props.value)
  return isNaN(n) ? 0 : n
})

const lightColors: Record<string, { bg: string; text: string; fill: string }> = {
  primary: { bg: 'rgba(24, 160, 88, 0.1)', text: '#18a058', fill: '#18a058' },
  info: { bg: 'rgba(32, 128, 240, 0.1)', text: '#2080f0', fill: '#2080f0' },
  warning: { bg: 'rgba(240, 160, 32, 0.1)', text: '#f0a020', fill: '#f0a020' },
  error: { bg: 'rgba(208, 48, 80, 0.1)', text: '#d03050', fill: '#d03050' },
  success: { bg: 'rgba(24, 160, 88, 0.1)', text: '#18a058', fill: '#18a058' },
  purple: { bg: 'rgba(112, 80, 232, 0.1)', text: '#7050e8', fill: '#7050e8' },
  cyan: { bg: 'rgba(0, 186, 189, 0.1)', text: '#00babd', fill: '#00babd' },
}

const darkColors: Record<string, { bg: string; text: string; fill: string }> = {
  primary: { bg: 'rgba(99, 226, 183, 0.12)', text: '#63e2b7', fill: '#63e2b7' },
  info: { bg: 'rgba(112, 192, 232, 0.12)', text: '#70c0e8', fill: '#70c0e8' },
  warning: { bg: 'rgba(242, 201, 125, 0.12)', text: '#f2c97d', fill: '#f2c97d' },
  error: { bg: 'rgba(232, 128, 128, 0.12)', text: '#e88080', fill: '#e88080' },
  success: { bg: 'rgba(99, 226, 183, 0.12)', text: '#63e2b7', fill: '#63e2b7' },
  purple: { bg: 'rgba(180, 142, 218, 0.12)', text: '#b48eda', fill: '#b48eda' },
  cyan: { bg: 'rgba(79, 209, 197, 0.12)', text: '#4fd1c5', fill: '#4fd1c5' },
}

const colorPalette = computed(() => (appStore.isDark ? darkColors : lightColors))
const colorStyle = computed(() => colorPalette.value[props.color] || colorPalette.value.primary)

const iconStyle = computed(() => ({
  backgroundColor: colorStyle.value.bg,
  color: colorStyle.value.text,
}))

const progressPercent = computed(() => {
  if (!props.progress) return 0
  const { current, total } = props.progress
  if (total <= 0) return 0
  return Math.min((current / total) * 100, 100)
})

const progressFillStyle = computed(() => ({
  width: `${progressPercent.value}%`,
  backgroundColor: colorStyle.value.fill,
}))

function formatNum(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1e12) return (n / 1e12).toFixed(1) + 'T'
  if (abs >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (abs >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (abs >= 1e3) return n.toLocaleString('en-US')
  return String(n)
}

let observer: IntersectionObserver | null = null

onMounted(() => {
  if (cardRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            isVisible.value = true
            observer?.disconnect()
          }
        })
      },
      { threshold: 0.1 },
    )
    observer.observe(cardRef.value)
  }
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<style scoped>
.stats-card {
  background: var(--card-bg, rgba(255,255,255,0.7));
  border-radius: 12px;
  padding: 20px;
  border: 1px solid var(--card-border, rgba(0,0,0,0.06));
  backdrop-filter: blur(8px);
  transition: all 0.3s ease;
  opacity: 0;
  transform: translateY(16px);
  animation: none;
}
.stats-card--visible {
  opacity: 1;
  transform: translateY(0);
  animation: card-appear 0.5s ease-out forwards;
  animation-delay: var(--stagger-delay);
}
@keyframes card-appear {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
.stats-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0,0,0,0.08);
}
.stats-card__inner {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.stats-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.stats-card__icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}
.stats-card__emoji {
  font-size: 16px;
  line-height: 1;
}
.stats-card__label {
  font-size: 13px;
  color: var(--n-text-color-3, #999);
  font-weight: 500;
}
.stats-card__value {
  font-size: 24px;
  font-weight: 700;
  color: var(--stat-color);
  line-height: 1.2;
}
.stats-card__subtitle {
  font-size: 12px;
  color: var(--n-text-color-3, #999);
}
.stats-card__sparkline {
  margin-top: 4px;
}
.stats-card__progress {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.stats-card__progress-bar {
  height: 6px;
  background: var(--card-border, rgba(0,0,0,0.06));
  border-radius: 3px;
  overflow: hidden;
}
.stats-card__progress-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease;
}
.stats-card__progress-text {
  font-size: 11px;
  color: var(--n-text-color-3, #999);
}
</style>
