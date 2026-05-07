<template>
  <div class="page-content">
    <div class="usage-view">
      <n-skeleton v-if="loading" type="table" :count="6" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('usageAnalysis') }}</h2>
          <n-space size="12" align="center">
            <n-button type="primary" ghost @click="exportXlsx">📥 {{ t('exportReport') }}</n-button>
            <n-button ghost @click="exportCsv">📥 {{ t('exportAllUsage') }}</n-button>
          </n-space>
        </div>
        <div class="filter-bar">
          <div class="filter-row">
            <n-select v-model:value="groupBy" :options="groupByOptions" :placeholder="t('groupBy')" style="width: 160px" />
            <n-date-picker v-model:value="dateRange" type="datetimerange" clearable size="small" style="width: 340px" :placeholder="[t('dateFrom'), t('dateTo')]" />
            <n-input v-model:value="filterUserId" :placeholder="t('filterUserId')" clearable size="small" style="width: 120px" />
            <n-input v-model:value="filterModel" :placeholder="t('filterModelName')" clearable size="small" style="width: 140px" />
            <n-input v-model:value="filterChannelId" :placeholder="t('filterChannelId')" clearable size="small" style="width: 120px" />
            <n-button type="primary" @click="search">🔍 {{ t('search') }}</n-button>
          </div>
        </div>
        <div v-if="summary" class="stats-row">
          <n-card size="small" class="stat-card"><n-statistic :label="t('totalRequests')" :value="summary.total_requests" /></n-card>
          <n-card size="small" class="stat-card"><n-statistic :label="t('inputTokens')" :value="formatNum(summary.total_prompt_tokens)" /></n-card>
          <n-card size="small" class="stat-card"><n-statistic :label="t('outputTokens')" :value="formatNum(summary.total_completion_tokens)" /></n-card>
          <n-card size="small" class="stat-card"><n-statistic :label="t('avgLatency')" :value="Math.round(summary.avg_latency_ms || 0)">
            <template #suffix>ms</template>
          </n-statistic></n-card>
        </div>
        <n-card size="small">
          <n-data-table :columns="columns" :data="items" :bordered="false" size="small" :row-key="(row: any) => row.key" />
          <n-empty v-if="items.length === 0 && !loadingMore" :description="t('noData')" style="margin-top: 32px" />
        </n-card>
        <div v-if="items.length > 0" class="load-more-wrap">
          <n-button v-if="hasMore" :loading="loadingMore" block @click="loadMore">{{ t('loadMore') }} ({{ items.length }}/{{ totalCount }})</n-button>
          <span v-else class="no-more-text">{{ t('noMore') }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue'
import { NSelect, NDatePicker, NInput, NButton, NDataTable, NStatistic, NCard, NEmpty, NSpace, NSkeleton } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { dashboardApi } from '@/utils/api'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const loadingMore = ref(false)
const items = ref<any[]>([])
const totalCount = ref(0)
const summary = ref<any>(null)
const groupBy = ref('day')
const dateRange = ref<[number, number] | null>(null)
const filterUserId = ref('')
const filterModel = ref('')
const filterChannelId = ref('')
const page = ref(1)
const PAGE_SIZE = 50

const hasMore = computed(() => items.value.length < totalCount.value)

const groupByOptions = computed(() => [
  { label: t('groupByDay'), value: 'day' },
  { label: t('groupByUser'), value: 'user' },
  { label: t('groupByModel'), value: 'model' },
  { label: t('groupByChannel'), value: 'channel' },
  { label: t('groupByDetail'), value: 'detail' },
])

function formatNum(v: any): string {
  if (v == null) return '0'
  const n = typeof v === 'string' ? parseInt(v, 10) : v
  if (isNaN(n)) return String(v)
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

const columns = computed(() => [
  { title: t('dimension'), key: 'key', width: 200, ellipsis: { tooltip: true } },
  { title: t('requests'), key: 'requests', width: 110, render: (row: any) => formatNum(row.requests), sorter: (a: any, b: any) => a.requests - b.requests },
  { title: t('inputTokens'), key: 'prompt_tokens', width: 130, render: (row: any) => formatNum(row.prompt_tokens), sorter: (a: any, b: any) => a.prompt_tokens - b.prompt_tokens },
  { title: t('outputTokens'), key: 'completion_tokens', width: 130, render: (row: any) => formatNum(row.completion_tokens), sorter: (a: any, b: any) => a.completion_tokens - b.completion_tokens },
  { title: t('totalTokens'), key: 'total_tokens', width: 130, render: (row: any) => h('span', { style: 'font-weight: 600' }, formatNum(row.total_tokens)), sorter: (a: any, b: any) => a.total_tokens - b.total_tokens },
  {
    title: t('success'), key: 'success_count', width: 100,
    render: (row: any) => {
      if (row.success_count == null) return '-'
      const fail = row.fail_count || 0
      return h('span', [
        h('span', { style: 'color: var(--n-success-color)' }, String(row.success_count)),
        fail > 0 ? h('span', { style: 'color: var(--n-error-color); margin-left: 4px' }, `/${fail}`) : null,
      ])
    },
  },
  {
    title: t('avgLatency'), key: 'avg_latency', width: 110,
    render: (row: any) => row.avg_latency == null ? '-' : `${Math.round(row.avg_latency)}ms`,
    sorter: (a: any, b: any) => (a.avg_latency || 0) - (b.avg_latency || 0),
  },
])

function getParams(append = false) {
  const params: Record<string, unknown> = { group_by: groupBy.value }
  if (dateRange.value) {
    params.date_from = new Date(dateRange.value[0]).toISOString().slice(0, 10)
    params.date_to = new Date(dateRange.value[1]).toISOString().slice(0, 10)
  }
  if (filterUserId.value) params.user_id = filterUserId.value
  if (filterModel.value) params.model = filterModel.value
  if (filterChannelId.value) params.channel_id = filterChannelId.value
  return params
}

async function fetchData(append = false) {
  if (append) loadingMore.value = true; else loading.value = true
  try {
    const res = await dashboardApi.usage(getParams(append))
    if (res.success && res.data) {
      const data = res.data as any
      if (append) items.value = [...items.value, ...(data.items || [])]
      else items.value = data.items || []
      totalCount.value = data.total || 0
      summary.value = data.summary || null
    }
  } catch {
    appStore.toastError('Failed to load usage data')
  } finally {
    loading.value = false; loadingMore.value = false
  }
}

function search() { page.value = 1; fetchData(false) }
function loadMore() { page.value++; fetchData(true) }

async function exportXlsx() {
  try {
    const params = getParams()
    const token = localStorage.getItem('token')
    const qs = new URLSearchParams({ ...params, fmt: 'xlsx' } as any).toString()
    const link = document.createElement('a')
    link.href = `/api/reports/export?${qs}`
    if (token) link.href += `&token=${token}`
    link.click()
    appStore.toastSuccess(t('exportStarted'))
  } catch (e: any) { appStore.toastError(e?.message || 'Export failed') }
}

async function exportCsv() {
  try {
    const params = getParams()
    const token = localStorage.getItem('token')
    const qs = new URLSearchParams({ ...params, fmt: 'csv' } as any).toString()
    const link = document.createElement('a')
    link.href = `/api/reports/export?${qs}`
    if (token) link.href += `&token=${token}`
    link.click()
    appStore.toastSuccess(t('exportStarted'))
  } catch (e: any) { appStore.toastError(e?.message || 'Export failed') }
}

onMounted(() => fetchData(false))
</script>

<style scoped>
.usage-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.filter-bar { margin-bottom: 16px; }
.filter-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.stats-row { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.stat-card { flex: 1; min-width: 150px; }
.load-more-wrap { padding: 16px 0; }
.no-more-text { color: var(--n-text-color-3); font-size: 13px; text-align: center; display: block; }
</style>
