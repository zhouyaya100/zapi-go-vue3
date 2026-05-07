<template>
  <div class="page-content">
    <div class="my-usage-view">
      <n-skeleton v-if="loading" type="table" :count="5" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('myUsage') }}</h2>
        </div>
        <div class="filter-bar">
          <div class="filter-row">
            <n-select v-model:value="groupBy" :options="groupOptions" style="width: 180px" />
            <n-date-picker v-model:value="dateRange" type="daterange" clearable size="medium" style="width: 280px" />
            <n-button type="primary" :loading="fetching" @click="fetchUsage">{{ t('apply') || 'Apply' }}</n-button>
            <n-button @click="exportReport"> 📥 {{ t('exportReport') || 'Export Report' }}</n-button>
          </div>
        </div>
        <div v-if="summary" class="summary-cards">
          <div class="summary-item">
            <span class="summary-label">{{ t('totalRequests') }}</span>
            <span class="summary-value">{{ formatNum(summary.total_requests) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('successRate') }}</span>
            <span class="summary-value">{{ summary.total_requests > 0 ? (summary.success_requests / summary.total_requests * 100).toFixed(1) : '0' }}%</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('totalTokens') }}</span>
            <span class="summary-value">{{ formatNum(summary.total_tokens) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('promptTokens') }}</span>
            <span class="summary-value">{{ formatNum(summary.total_prompt_tokens) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('completionTokens') }}</span>
            <span class="summary-value">{{ formatNum(summary.total_completion_tokens) }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('avgLatency') }}</span>
            <span class="summary-value">{{ (summary.avg_latency_ms ?? 0).toFixed(0) }}ms</span>
          </div>
        </div>
        <n-card class="table-card" size="small">
          <n-data-table
            :columns="columns"
            :data="items"
            :bordered="false"
            :single-line="false"
            size="small"
            :pagination="false"
            :row-key="(row: any) => row.key"
          />
          <n-empty v-if="items.length === 0" :description="t('noUsageData') || 'No usage data'" />
          <div v-if="hasMore" class="load-more-wrap">
            <n-button :loading="loadingMore" dashed @click="loadMore">{{ t('loadMore') || 'Load More' }}</n-button>
          </div>
        </n-card>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NSelect, NDatePicker, NButton, NDataTable, NEmpty, NCard, NSkeleton } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { myApi, reportApi } from '@/utils/api'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const fetching = ref(false)
const loadingMore = ref(false)
const items = ref<any[]>([])
const summary = ref<any>(null)
const groupBy = ref('day')
const dateRange = ref<[number, number] | null>(null)
const offset = ref(0)
const total = ref(0)
const PAGE_SIZE = 50

const hasMore = computed(() => items.value.length < total.value)

const groupOptions = [
  { label: t('groupByDay') || 'By Day', value: 'day' },
  { label: t('groupByModel') || 'By Model', value: 'model' },
]

const columns = computed(() => [
  {
    title: groupBy.value === 'day' ? (t('date') || 'Date') : (t('model') || 'Model'),
    key: 'key',
    width: 180,
    render: (row: any) => h('span', { style: 'font-weight: 500' }, row.key),
  },
  { title: t('requests') || 'Requests', key: 'requests', width: 100, render: (row: any) => formatNum(row.requests) },
  { title: t('promptTokens') || 'Prompt', key: 'prompt_tokens', width: 120, render: (row: any) => formatNum(row.prompt_tokens) },
  { title: t('completionTokens') || 'Completion', key: 'completion_tokens', width: 120, render: (row: any) => formatNum(row.completion_tokens) },
  { title: t('totalTokens') || 'Total', key: 'total_tokens', width: 120, render: (row: any) => h('span', { style: 'font-weight: 600' }, formatNum(row.total_tokens)) },
  {
    title: t('successRate') || 'Success',
    key: 'success_rate',
    width: 100,
    render: (row: any) => {
      const total = (row.success_count ?? 0) + (row.fail_count ?? 0)
      return total === 0 ? '-' : `${((row.success_count ?? 0) / total * 100).toFixed(1)}%`
    },
  },
  {
    title: t('avgLatency') || 'Avg Latency',
    key: 'avg_latency',
    width: 110,
    render: (row: any) => row.avg_latency == null || row.avg_latency === 0 ? '-' : `${row.avg_latency.toFixed(0)}ms`,
  },
])

import { h } from 'vue'

function formatNum(v: any): string {
  if (v == null) return '0'
  const n = typeof v === 'string' ? parseInt(v, 10) : v
  if (isNaN(n)) return String(v)
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString()
}

function getDateFrom(): string {
  if (!dateRange.value) {
    const d = new Date()
    d.setDate(d.getDate() - 30)
    return d.toISOString().split('T')[0]
  }
  return new Date(dateRange.value[0]).toISOString().split('T')[0]
}

function getDateTo(): string {
  return dateRange.value
    ? new Date(dateRange.value[1]).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0]
}

async function fetchUsage() {
  fetching.value = true
  offset.value = 0
  try {
    const res = await myApi.usage({ group_by: groupBy.value, date_from: getDateFrom(), date_to: getDateTo() } as any)
    if (res.success && res.data) {
      items.value = (res.data as any).items || []
      total.value = (res.data as any).total || 0
      summary.value = (res.data as any).summary || null
    }
  } catch {
    appStore.toastError('Failed to load usage data')
  } finally {
    fetching.value = false
  }
}

async function loadMore() {
  loadingMore.value = true
  offset.value += PAGE_SIZE
  try {
    const res = await myApi.usage({ group_by: groupBy.value, date_from: getDateFrom(), date_to: getDateTo(), offset: offset.value } as any)
    if (res.success && res.data) {
      items.value.push(...((res.data as any).items || []))
    }
  } catch {
    appStore.toastError('Failed to load more data')
    offset.value -= PAGE_SIZE
  } finally {
    loadingMore.value = false
  }
}

async function exportReport() {
  try {
    const url = reportApi.exportMyUrl ? reportApi.exportMyUrl({ fmt: 'xlsx', group_by: groupBy.value, date_from: getDateFrom(), date_to: getDateTo() }) : ''
    // Fallback: direct download
    const token = localStorage.getItem('token')
    const params = new URLSearchParams({ fmt: 'xlsx', group_by: groupBy.value, date_from: getDateFrom(), date_to: getDateTo() })
    const link = document.createElement('a')
    link.href = `/api/reports/my/export?${params.toString()}`
    if (token) link.href += `&token=${token}`
    link.click()
    appStore.toastSuccess(t('exportStarted') || 'Export started')
  } catch {
    appStore.toastError(t('exportFailed') || 'Export failed')
  }
}

onMounted(async () => {
  loading.value = true
  try {
    await fetchUsage()
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.my-usage-view { padding: 4px; }
.view-header { margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.filter-bar { margin-bottom: 16px; }
.filter-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.summary-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; margin-bottom: 16px; }
.summary-item { display: flex; flex-direction: column; gap: 4px; padding: 12px; border-radius: 8px; background: var(--n-color-embedded); }
.summary-label { font-size: 12px; color: var(--n-text-color-3); }
.summary-value { font-size: 18px; font-weight: 600; }
.load-more-wrap { display: flex; justify-content: center; padding: 16px 0; }
</style>
