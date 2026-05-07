<template>
  <div class="dashboard-chart">
    <div class="chart-header">
      <h3>{{ t('usageOverview') }}</h3>
      <n-space size="small">
        <n-button
          v-for="opt in dateOptions"
          :key="opt.value"
          :type="dateRange === opt.value ? 'primary' : 'default'"
          size="small"
          @click="$emit('update:dateRange', opt.value)"
        >
          {{ opt.label }}
        </n-button>
      </n-space>
    </div>
    <div class="chart-body">
      <canvas ref="canvasRef"></canvas>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { NSpace, NButton } from 'naive-ui'
import { useI18n } from '@/locales'

const props = defineProps<{
  chartData: any[]
  dateRange: string
  dateOptions: { label: string; value: string }[]
}>()

defineEmits<{ 'update:dateRange': [value: string] }>()

const { t } = useI18n()
const canvasRef = ref<HTMLCanvasElement | null>(null)
let chartInstance: any = null

function renderChart() {
  if (!canvasRef.value || !props.chartData || props.chartData.length === 0) return
  destroyChart()
  // Simple canvas chart rendering - in production use Chart.js
  const ctx = canvasRef.value.getContext('2d')
  if (!ctx) return
  const sorted = [...props.chartData].sort((a, b) => (a.key || '').localeCompare(b.key || ''))
  const w = canvasRef.value.parentElement?.clientWidth || 600
  const h = 300
  canvasRef.value.width = w
  canvasRef.value.height = h
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.documentElement.classList.contains('dark')
  ctx.fillStyle = isDark ? '#1a1a1a' : '#fff'
  ctx.fillRect(0, 0, w, h)
  if (sorted.length === 0) return
  const maxVal = Math.max(...sorted.map(d => d.requests || 0), 1)
  const barW = Math.min(40, (w - 80) / sorted.length - 4)
  const chartH = h - 60
  const startX = 50
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const y = 30 + chartH * (1 - i / 4)
    ctx.beginPath(); ctx.moveTo(startX, y); ctx.lineTo(w - 20, y); ctx.stroke()
  }
  const color = isDark ? '#63e2b7' : '#18a058'
  sorted.forEach((d, i) => {
    const x = startX + i * ((w - 80) / sorted.length) + ((w - 80) / sorted.length - barW) / 2
    const barH = (d.requests / maxVal) * chartH
    ctx.fillStyle = color
    ctx.fillRect(x, 30 + chartH - barH, barW, barH)
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'
    ctx.font = '10px sans-serif'
    ctx.textAlign = 'center'
    if (sorted.length <= 20 || i % Math.ceil(sorted.length / 15) === 0) {
      const label = d.key?.slice(5) || ''
      ctx.fillText(label, x + barW / 2, h - 8)
    }
  })
}

function destroyChart() {
  if (chartInstance) { chartInstance.destroy(); chartInstance = null }
}

watch(() => props.chartData, () => { nextTick(renderChart) }, { deep: true })
onMounted(() => { nextTick(renderChart) })
onUnmounted(destroyChart)
</script>

<style scoped>
.dashboard-chart { margin-top: 8px; }
.chart-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.chart-header h3 { margin: 0; font-size: 16px; font-weight: 600; }
.chart-body { position: relative; height: 300px; }
.chart-body canvas { width: 100% !important; height: 100% !important; }
</style>
