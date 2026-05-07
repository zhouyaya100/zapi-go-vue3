<template>
  <span
    class="animated-counter"
    :class="{ 'animated-counter--bouncing': isBouncing }"
  >{{ displayValue }}</span>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'

const props = withDefaults(defineProps<{
  target: number
  duration?: number
  decimals?: number
  prefix?: string
  suffix?: string
  compact?: boolean
}>(), {
  duration: 1000,
  decimals: 0,
  prefix: '',
  suffix: '',
  compact: false,
})

const displayValue = ref('0')
const isBouncing = ref(false)

let rafId: number | null = null
let bounceTimeout: ReturnType<typeof setTimeout> | null = null

function formatCompact(n: number): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1e12) return sign + (abs / 1e12).toFixed(1) + 'T'
  if (abs >= 1e9) return sign + (abs / 1e9).toFixed(1) + 'B'
  if (abs >= 1e6) return sign + (abs / 1e6).toFixed(1) + 'M'
  if (abs >= 1e3) return sign + n.toLocaleString('en-US')
  return String(n)
}

function formatValue(n: number): string {
  if (props.compact) return `${props.prefix}${formatCompact(n)}${props.suffix}`
  return `${props.prefix}${n.toFixed(props.decimals)}${props.suffix}`
}

function bounce() {
  if (bounceTimeout !== null) clearTimeout(bounceTimeout)
  isBouncing.value = true
  bounceTimeout = setTimeout(() => {
    isBouncing.value = false
  }, 300)
}

function animateTo(target: number) {
  const num = typeof target === 'number' && !isNaN(target) ? target : 0
  if (rafId !== null) cancelAnimationFrame(rafIdId)
  if (num === 0) {
    displayValue.value = formatValue(0)
    return
  }
  const start = performance.now()
  const from = 0
  const duration = props.duration

  function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3)
  }

  function tick(now: number) {
    const elapsed = now - start
    const progress = Math.min(elapsed / duration, 1)
    const eased = easeOutCubic(progress)
    const current = from + (num - from) * eased
    displayValue.value = formatValue(current)
    if (progress < 1) {
      rafId = requestAnimationFrame(tick)
    } else {
      displayValue.value = formatValue(num)
      rafId = null
      bounce()
    }
  }

  rafId = requestAnimationFrame(tick)
}

// Fix: use proper var name
let rafIdId: number | null = null

watch(
  () => props.target,
  (newVal) => {
    const num = typeof newVal === 'number' && !isNaN(newVal) ? newVal : 0
    if (rafId !== null) cancelAnimationFrame(rafId)
    if (rafIdId !== null) cancelAnimationFrame(rafIdId)
    rafIdId = null
    const start = performance.now()
    const duration = props.duration
    function easeOutCubic(t: number): number {
      return 1 - Math.pow(1 - t, 3)
    }
    function tick(now: number) {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = easeOutCubic(progress)
      const current = num * eased
      displayValue.value = formatValue(current)
      if (progress < 1) {
        rafIdId = requestAnimationFrame(tick)
      } else {
        displayValue.value = formatValue(num)
        rafIdId = null
        bounce()
      }
    }
    rafIdId = requestAnimationFrame(tick)
  },
  { immediate: true },
)

onUnmounted(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
  if (rafIdId !== null) cancelAnimationFrame(rafIdId)
  if (bounceTimeout !== null) clearTimeout(bounceTimeout)
})
</script>

<style scoped>
.animated-counter {
  display: inline-block;
  transition: transform 0.3s ease;
}
.animated-counter--bouncing {
  animation: counter-bounce 0.3s ease;
}
@keyframes counter-bounce {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}
</style>
