<template>
  <div class="page-content">
    <div class="operator-logs-view">
      <div class="view-header">
        <h2 class="view-title">{{ t('logs') }}</h2>
        <div class="header-actions">
          <n-switch v-model:value="autoRefresh" size="small">
            <template #checked>{{ t('autoRefresh') }}</template>
            <template #unchecked>{{ t('autoRefresh') }}</template>
          </n-switch>
        </div>
      </div>
      <div class="filter-bar">
        <div class="filter-row">
          <n-select v-model:value="filters.model" :options="modelOptions" :placeholder="t('model')" clearable size="small" style="width: 180px" />
          <n-select v-model:value="filters.success" :options="statusOptions" placeholder="Status" clearable size="small" style="width: 140px" />
          <n-input v-model:value="filters.user" :placeholder="t('username')" size="small" clearable style="width: 140px" />
          <n-date-picker v-model:value="filters.dateRange" type="datetimerange" size="small" clearable style="width: 260px" />
          <n-input-number v-model:value="filters.minTokens" :placeholder="t('minTokens')" size="small" clearable style="width: 120px" />
          <n-input-number v-model:value="filters.maxTokens" :placeholder="t('maxTokens')" size="small" clearable style="width: 120px" />
          <n-button type="primary" size="small" @click="fetchLogs">🔍 {{ t('search') }}</n-button>
          <n-button size="small" @click="resetFilters">{{ t('resetFilter') }}</n-button>
          <n-button type="success" size="small" @click="exportLogs">📥 {{ t('exportLogs') }}</n-button>
        </div>
      </div>
      <div v-if="logs.length" class="stats-row">
        <n-statistic label="Total" :value="stats.total" />
        <n-statistic label="Tokens" :value="stats.tokens" />
        <n-statistic label="Success" :value="stats.successRate + '%'" />
      </div>
      <n-skeleton v-if="loading" type="table" :count="5" />
      <n-data-table v-else :columns="columns" :data="logs" :bordered="false" size="small" striped :row-props="rowProps" />
      <n-modal v-model:show="errorModalShow" preset="card" title="Error Detail" style="max-width: 500px">
        <n-code :code="errorMessage" word-wrap />
      </n-modal>
      <div v-if="logs.length < totalCount" class="load-more-wrap">
        <n-button quaternary type="primary" @click="loadMore"> ↓ {{ t('loadMore') }} ({{ logs.length }}/{{ totalCount }}) </n-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch, h } from 'vue'
import { NSelect, NInput, NInputNumber, NDatePicker, NButton, NSwitch, NDataTable, NStatistic, NSkeleton, NModal, NCode } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { logApi } from '@/utils/api'

const { t } = useI18n()
const appStore = useAppStore()
const router = useRouter()
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()

const loading = ref(false)
const logs = ref<any[]>([])
const totalCount = ref(0)
const autoRefresh = ref(false)
const errorModalShow = ref(false)
const errorMessage = ref('')
const modelOptions = ref<{ label: string; value: string }[]>([])

const filters = reactive({
  model: null as string | null,
  success: '' as string,
  user: '' as string,
  dateRange: null as [number, number] | null,
  minTokens: null as number | null,
  maxTokens: null as number | null,
  offset: 0,
  limit: 50,
})

const statusOptions = [
  { label: t('all') || 'All', value: '' },
  { label: t('success') || 'Success', value: 'true' },
  { label: t('failed') || 'Failed', value: 'false' },
]

let refreshTimer: ReturnType<typeof setInterval> | null = null

const stats = computed(() => {
  const total = logs.value.length
  const successCount = logs.value.filter((l: any) => l.success).length
  const tokens = logs.value.reduce((sum: number, l: any) => sum + (l.input_tokens || 0) + (l.output_tokens || 0), 0)
  return { total, tokens, successRate: total ? (successCount / total * 100).toFixed(1) : '0' }
})

const columns = [
  { title: 'Model', key: 'model', width: 140 },
  { title: 'User', key: 'username', width: 100 },
  { title: 'Status', key: 'success', width: 60, render: (row: any) => row.success ? '✓' : '✗' },
  { title: 'Input', key: 'input_tokens', width: 100 },
  { title: 'Output', key: 'output_tokens', width: 100 },
  { title: 'Latency', key: 'latency', width: 80 },
  { title: 'Time', key: 'created_at', width: 160 },
]

function showError(log: any) {
  errorMessage.value = log.error_message || 'Unknown error'
  errorModalShow.value = true
}

function rowProps(row: any) {
  return { style: 'cursor: pointer', onClick: () => row.success === false && showError(row) }
}

async function fetchLogs(append = false) {
  loading.value = !append
  try {
    const params: Record<string, unknown> = { offset: append ? logs.value.length : 0, limit: filters.limit }
    if (filters.model) params.model = filters.model
    if (filters.success) params.success = filters.success
    if (filters.user) params.username = filters.user
    if (filters.minTokens) params.min_tokens = filters.minTokens
    if (filters.maxTokens) params.max_tokens = filters.maxTokens
    if (filters.dateRange) {
      params.start_date = new Date(filters.dateRange[0]).toISOString()
      params.end_date = new Date(filters.dateRange[1]).toISOString()
    }
    const res = await logApi.list(params)
    if (append) logs.value.push(...(res?.items || []))
    else logs.value = res?.items || []
    totalCount.value = res?.total || logs.value.length
  } catch (e: any) {
    appStore.toastError(e.message)
  } finally {
    loading.value = false
  }
}

function loadMore() { fetchLogs(true) }

function resetFilters() {
  filters.model = null; filters.success = ''; filters.user = ''; filters.dateRange = null
  filters.minTokens = null; filters.maxTokens = null; filters.offset = 0; filters.limit = 50
  fetchLogs()
}

async function exportLogs() {
  try {
    const now = new Date()
    const params: Record<string, unknown> = {
      fmt: 'xlsx', group_by: 'detail',
      date_from: new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10),
      date_to: now.toISOString().slice(0, 10),
    }
    const token = localStorage.getItem('token')
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    const link = document.createElement('a')
    link.href = `/api/reports/export?${qs}`
    if (token) link.href += `&token=${token}`
    link.click()
    appStore.toastSuccess('Export started')
  } catch (e: any) {
    appStore.toastError(e.message)
  }
}

watch(autoRefresh, (val) => {
  if (val) refreshTimer = setInterval(() => fetchLogs(), 15000)
  else { if (refreshTimer) clearInterval(refreshTimer); refreshTimer = null }
})

onMounted(() => {
  const search = (route.query as any).search
  if (search) { filters.model = search; appStore.setGlobalSearchQuery('') }
  fetchLogs()
})

onUnmounted(() => { if (refreshTimer) clearInterval(refreshTimer) })
</script>

<style scoped>
.operator-logs-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.header-actions { display: flex; align-items: center; gap: 12px; }
.filter-bar { margin-bottom: 16px; }
.filter-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.stats-row { display: flex; gap: 24px; margin-bottom: 16px; padding: 12px 0; }
.load-more-wrap { display: flex; justify-content: center; padding: 16px 0; }
</style>
