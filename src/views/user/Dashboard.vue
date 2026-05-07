<template>
  <div class="page-content">
    <div class="operator-dashboard">
      <template v-if="store.operatorLoading">
        <n-skeleton type="card" :count="5" />
        <n-skeleton type="chart" style="margin-top: 24px" />
      </template>
      <template v-else>
        <n-alert v-if="!dash?.group_name" type="warning" style="margin-bottom: 20px">
          {{ t('noGroupWarn') }}
        </n-alert>
        <section class="dashboard-section">
          <h2 class="section-title">{{ t('myInfo') }}</h2>
          <div class="stats-grid stats-grid--4">
            <stats-card :label="t('tokenCountQuota')" :value="dash?.token_count ?? 0" color="primary" icon-key="🔑" />
            <stats-card :label="t('tokenUsageQuota')" :value="dash?.token_quota_used ?? 0" color="info" icon-key="📊" :progress="quotaProgress" compact />
            <stats-card :label="t('group')" :value="0" :text-value="dash?.group_name || '--'" color="purple" icon-key="👥" />
            <stats-card :label="t('authedModels')" :value="modelCount" color="success" icon-key="🤖" />
          </div>
        </section>
        <n-divider style="margin: 32px 0 24px">
          <span class="divider-label">📊 {{ t('platformStats') }}</span>
        </n-divider>
        <section class="dashboard-section">
          <div class="stats-grid stats-grid--4">
            <stats-card :label="t('requests')" :value="dash?.total_requests ?? 0" :subtitle="successRate" color="info" icon-key="📨" />
            <stats-card :label="t('tokenUsage')" :value="totalTokens" color="warning" icon-key="📊" compact />
            <stats-card :label="t('avgLatency')" :value="avgLatency" color="purple" suffix="ms" :decimals="0" icon-key="⏱️" />
            <stats-card :label="t('rpm') + ' / ' + t('tpm')" :value="rpmTpm" color="primary" icon-key="⚡" />
          </div>
        </section>
        <section class="dashboard-section" style="margin-top: 28px">
          <dashboard-chart :chart-data="store.operatorChartData" :date-range="dateRange" :date-options="dateOptions" @update:date-range="onDateRangeChange" />
        </section>
        <section v-if="dash?.recent_logs?.length" class="dashboard-section" style="margin-top: 28px">
          <h2 class="section-title">{{ t('recentLogs') }}</h2>
          <div class="recent-logs">
            <div v-for="(log, i) in dash.recent_logs.slice(0, 10)" :key="i" class="log-item">
              <span class="log-model">{{ log.model }}</span>
              <span class="log-latency">{{ log.latency_ms }}ms</span>
              <n-tag :type="log.success ? 'success' : 'error'" size="small">{{ log.success ? '✓' : '✗' }}</n-tag>
              <span class="log-time">{{ log.created_at }}</span>
            </div>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { NSkeleton, NAlert, NDivider, NTag } from 'naive-ui'
import { useI18n } from '@/locales'
import { useDashboardStore } from '@/stores/dashboard'
import StatsCard from '@/components/common/StatsCard.vue'
import DashboardChart from '@/components/common/DashboardChart.vue'

const { t } = useI18n()
const store = useDashboardStore()

const dateRange = ref(localStorage.getItem('dashDateRange') || '30d')

const dateOptions = [
  { label: t('dateRange7d'), value: '7d' },
  { label: t('dateRange14d'), value: '14d' },
  { label: t('dateRange30d'), value: '30d' },
  { label: t('dateRange90d'), value: '90d' },
]

const dash = computed(() => store.operatorDashboard)
const modelCount = computed(() => dash.value?.model_stats?.length ?? 0)

const quotaProgress = computed(() => {
  if (!dash.value) return null
  const total = Number(dash.value.token_quota)
  const used = Number(dash.value.token_quota_used)
  return total <= 0 ? null : { current: used, total }
})

const totalTokens = computed(() =>
  (Number(dash.value?.total_prompt_tokens) || 0) + (Number(dash.value?.total_completion_tokens) || 0)
)

const successRate = computed(() => {
  if (!dash.value) return ''
  const total = Number(dash.value.total_requests) || 0
  const success = Number(dash.value.success_requests) || 0
  return total === 0 ? '0%' : (success / total * 100).toFixed(1) + '%'
})

const avgLatency = computed(() => {
  const stats = dash.value?.model_stats
  if (!stats?.length) return 0
  const totalWeighted = stats.reduce((sum: number, s: any) => sum + s.count * (s.avg_latency ?? 0), 0)
  const totalCount = stats.reduce((sum: number, s: any) => sum + s.count, 0)
  return totalCount > 0 ? Math.round(totalWeighted / totalCount) : 0
})

const rpmTpm = computed(() => {
  const rpm = dash.value?.rpm ?? -1
  const tpm = dash.value?.tpm ?? -1
  return `${rpm === -1 ? '∞' : rpm} / ${tpm === -1 ? '∞' : tpm}`
})

function getDateRange(range: string) {
  const to = new Date().toISOString().slice(0, 10)
  let days = 30
  if (range === '7d') days = 7
  else if (range === '14d') days = 14
  else if (range === '90d') days = 90
  const from = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
  return { from, to }
}

function onDateRangeChange(val: string) {
  dateRange.value = val
  localStorage.setItem('dashDateRange', val)
  const { from, to } = getDateRange(val)
  store.setOperatorDateRange(from, to)
  store.fetchOperatorChart()
}

watch(dateRange, () => {
  const { from, to } = getDateRange(dateRange.value)
  store.setOperatorDateRange(from, to)
})

onMounted(async () => {
  await store.fetchOperatorDashboard()
  await store.fetchOperatorChart()
})
</script>

<style scoped>
.operator-dashboard { padding: 4px; }
.dashboard-section { margin-bottom: 8px; }
.section-title { font-size: 18px; font-weight: 600; margin: 0 0 16px; color: var(--n-text-color); }
.stats-grid { display: grid; gap: 16px; }
.stats-grid--4 { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.divider-label { font-size: 14px; }
.recent-logs { display: flex; flex-direction: column; gap: 6px; }
.log-item { display: flex; align-items: center; gap: 12px; padding: 6px 0; font-size: 13px; }
.log-model { flex: 1; font-weight: 500; }
.log-latency { color: var(--n-text-color-3); min-width: 60px; }
.log-time { color: var(--n-text-color-3); font-size: 12px; }
</style>
