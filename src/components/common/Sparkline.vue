<template>
  <svg
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    class="sparkline"
    role="img"
    aria-label="Sparkline chart"
  >
    <path
      v-if="linePath"
      :d="linePath"
      fill="none"
      :stroke="color"
      :stroke-width="strokeWidth"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <path
      v-if="areaPath"
      :d="areaPath"
      :fill="gradientId"
      opacity="0.15"
    />
    <defs>
      <linearGradient :id="uid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="color" stop-opacity="0.3" />
        <stop offset="100%" :stop-color="color" stop-opacity="0" />
      </linearGradient>
    </defs>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  data: number[]
  width?: number
  height?: number
  color?: string
  strokeWidth?: number
}>(), {
  width: 80,
  height: 24,
  color: 'currentColor',
  strokeWidth: 1.5,
})

const uid = computed(() => `sparkline-grad-${Math.random().toString(36).slice(2, 9)}`)
const gradientId = computed(() => `url(#${uid.value})`)

const linePath = computed(() => {
  const { data, width, height, strokeWidth } = props
  if (!data || data.length < 2) return ''
  const min = Math.min(...data)
  const max = Math.max(...data) - min || 1
  const pad = strokeWidth
  const cw = width - pad * 2
  const ch = height - pad * 2
  const points = data.map((v, i) => ({
    x: pad + (i / (data.length - 1)) * cw,
    y: pad + ch - ((v - min) / max) * ch,
  }))
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`
  }
  return d
})

const areaPath = computed(() => {
  const { data, width, height, strokeWidth } = props
  if (!data || data.length < 2) return ''
  const min = Math.min(...data)
  const max = Math.max(...data) - min || 1
  const pad = strokeWidth
  const cw = width - pad * 2
  const ch = height - pad * 2
  const points = data.map((v, i) => ({
    x: pad + (i / (data.length - 1)) * cw,
    y: pad + ch - ((v - min) / max) * ch,
  }))
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`
  }
  d += ` L ${points[points.length - 1].x.toFixed(2)} ${height.toFixed(2)}`
  d += ` L ${points[0].x.toFixed(2)} ${height.toFixed(2)} Z`
  return d
})
</script>

<style scoped>
.sparkline {
  display: block;
}
</style>
