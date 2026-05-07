<template>
  <div class="admin-dashboard">
    <n-spin :show="loading">
      <!-- My Info Section -->
      <section class="dashboard-section">
        <h2 class="section-title">{{ t('myInfo') }}</h2>
        <div class="stats-grid stats-grid--5">
          <stats-card :label="t('tokenCountQuota')" :value="dashboard?.token_count ?? 0" color="primary" icon-key="🔑" />
          <stats-card :label="t('tokenUsageQuota')" :value="toNum(dashboard?.token_quota_used)" color="info" icon-key="📊" :progress="quotaProgress" compact />
          <stats-card :label="t('group')" :value="0" :text-value="dashboard?.group_name || '--'" color="purple" icon-key="👥" />
          <stats-card :label="t('inputTokens')" :value="toNum(dashboard?.total_prompt_tokens)" color="success" icon-key="⬇️" compact />
          <stats-card :label="t('outputTokens')" :value="toNum(dashboard?.total_completion_tokens)" color="warning" icon-key="⬆️" compact />
        </div>

        <!-- Rate Mode Info -->
        <div v-if="dashboard?.rate_mode" class="rate-mode-info" style="margin-top: 16px;">
          <div class="rate-mode-item">
            <span class="rate-mode-label">{{ t('rateMode') }}:</span>
            <n-tag :type="rateModeTag" size="small">{{ formatRateMode(dashboard.rate_mode) }}</n-tag>
          </div>
        </div>

        <!-- Model Limits -->
        <div v-if="dashboard?.model_rate_limits && Object.keys(dashboard.model_rate_limits).length > 0" class="model-limits-info" style="margin-top: 16px;">
          <div class="model-limits-label">{{ t('modelRateLimits') }}</div>
          <div class="model-limits-grid">
            <template v-for="(limits, model) in dashboard.model_rate_limits" :key="model">
              <div class="model-limit-name">{{ model }}</div>
              <div class="model-limit-values">
                <span class="model-limit-rpm">RPM: {{ limits.rpm }}</span>
                <span class="model-limit-tpm">TPM: {{ limits.tpm }}</span>
              </div>
            </template>
          </div>
        </div>
      </section>

      <n-divider />

      <!-- Platform Stats Section -->
      <section class="dashboard-section">
        <h2 class="section-title">{{ t('platformStats') }}</h2>
        <div class="stats-grid stats-grid--5">
          <stats-card :label="t('requests')" :value="platformStats.total_requests" color="primary" icon-key="📡" :spark-data="requestsChartData" />
          <stats-card :label="t('successRate')" :value="0" :text-value="successRate + '%'" color="success" icon-key="✅" />
          <stats-card :label="t('inputTokens')" :value="toNum(platformStats.total_prompt_tokens)" color="info" icon-key="⬇️" compact />
          <stats-card :label="t('outputTokens')" :value="toNum(platformStats.total_completion_tokens)" color="warning" icon-key="⬆️" compact />
          <stats-card :label="t('totalTok')" :value="totalTokens" color="purple" icon-key="🔢" compact />
        </div>
      </section>

      <n-divider />

      <!-- Recent Logs -->
      <section class="dashboard-section">
        <h2 class="section-title">{{ t('recentLogs') }}</h2>
        <n-data-table
          :columns="logColumns"
          :data="recentLogs"
          :bordered="false"
          size="small"
          style="width: 100%"
        />
        <n-empty v-if="recentLogs.length === 0" :description="t('noLogs')" style="margin-top: 16px" />
      </section>
    </n-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NSpin, NDivider, NDataTable, NEmpty, NTag } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { dashboardApi } from '@/utils/api'
import type { Log } from '@/types'
import StatsCard from '@/components/common/StatsCard.vue'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const dashboard = ref<any>(null)
const recentLogs = ref<Log[]>([])
const chartData = ref<any[]>([])

const platformStats = computed(() => {
  if (!dashboard.value) return { total_requests: 0, success_requests: 0, total_prompt_tokens: 0, total_completion_tokens: 0 }
  const d = dashboard.value
  if (d.platform_total_requests !== undefined) {
    return { total_requests: d.platform_total_requests, success_requests: d.platform_success_requests, total_prompt_tokens: d.platform_total_prompt_tokens, total_completion_tokens: d.platform_total_completion_tokens }
  }
  return { total_requests: d.total_requests ?? 0, success_requests: d.success_requests ?? 0, total_prompt_tokens: d.total_prompt_tokens ?? 0, total_completion_tokens: d.total_completion_tokens ?? 0 }
})

const totalTokens = computed(() => toNum(platformStats.value.total_prompt_tokens) + toNum(platformStats.value.total_completion_tokens))

const successRate = computed(() => {
  if (!platformStats.value.total_requests) return '0.0'
  return (platformStats.value.success_requests / platformStats.value.total_requests * 100).toFixed(1)
})

const quotaProgress = computed(() => {
  if (!dashboard.value) return null
  const total = toNum(dashboard.value.token_quota)
  const used = toNum(dashboard.value.token_quota_used)
  if (total <= 0) return null
  return { current: used, total }
})

const rateModeTag = computed(() => {
  const mode = dashboard.value?.rate_mode
  if (mode === 'admin') return 'success'
  if (mode === 'custom') return 'warning'
  if (mode === 'per_model') return 'info'
  return 'default'
})

function formatRateMode(mode: string) {
  if (mode === 'admin') return t('adminUnlimited')
  if (mode === 'inherit') return t('inheritGroup')
  if (mode === 'global') return t('globalMode')
  if (mode === 'per_model') return t('perModelMode')
  return mode
}

const requestsChartData = computed(() => {
  if (!chartData.value || chartData.value.length === 0) return undefined
  return [...chartData.value].sort((a, b) => (a.key || '').localeCompare(b.key || '')).map(d => typeof d.requests === 'number' ? d.requests : toNum(d.requests))
})

const logColumns = computed(() => [
  { title: t('time'), key: 'created_at', width: 170, render: (row: Log) => row.created_at ? new Date(row.created_at).toLocaleString() : '-' },
  { title: t('model'), key: 'model', ellipsis: true },
  { title: t('channelName'), key: 'channel_name', width: 120 },
  { title: t('inputTok'), key: 'prompt_tokens', width: 80, render: (row: Log) => row.prompt_tokens ?? '-' },
  { title: t('outputTok'), key: 'completion_tokens', width: 80, render: (row: Log) => row.completion_tokens ?? '-' },
  { title: t('quota'), key: 'quota', width: 80, render: (row: Log) => row.quota ?? '-' },
])

function toNum(v: any): number {
  if (v == null) return 0
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

onMounted(async () => {
  try {
    const res = await dashboardApi.admin()
    if (res.success && res.data) {
      dashboard.value = res.data
      recentLogs.value = res.data.recent_logs ?? []
      chartData.value = res.data.chart_data ?? []
    }
  } catch { /* ignore */ } finally { loading.value = false }
})
</script>

<style scoped>
.admin-dashboard { padding: 4px; }
.dashboard-section { margin-bottom: 8px; }
.section-title { font-size: 18px; font-weight: 600; margin: 0 0 16px; color: var(--n-text-color); }
.stats-grid { display: grid; gap: 16px; }
.stats-grid--5 { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
.stats-grid--3 { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
.rate-mode-info { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.rate-mode-item { display: flex; align-items: center; gap: 6px; }
.rate-mode-label { font-size: 13px; color: var(--n-text-color-3); }
.model-limits-info { }
.model-limits-label { font-size: 14px; font-weight: 500; margin-bottom: 8px; }
.model-limits-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; font-size: 13px; }
.model-limit-name { color: var(--n-text-color-2); }
.model-limit-values { display: flex; gap: 12px; }
.model-limit-rpm, .model-limit-tpm { color: var(--n-text-color-3); }
</style>
