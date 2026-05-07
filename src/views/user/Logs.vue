<template>
  <div class="page-content">
    <div class="logs-view">
      <div class="view-header">
        <h2 class="view-title">{{ t('logs') }}</h2>
        <n-space size="small" align="center">
          <n-input
            v-model:value="modelFilter"
            :placeholder="t('model')"
            clearable
            size="small"
            style="width: 140px"
          />
          <n-button size="small" @click="fetchLogs">
            {{ t('refresh') || 'Refresh' }}
          </n-button>
        </n-space>
      </div>
      <n-skeleton v-if="loading" type="table" :count="6" />
      <n-data-table
        v-else
        :columns="columns"
        :data="logs"
        :bordered="false"
        :scroll-x="900"
        size="small"
        :row-key="(row: any) => row.id"
        :pagination="pagination"
        style="width: 100% !important"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NDataTable, NInput, NButton, NSpace, NSkeleton, NTag } from 'naive-ui'
import { useI18n } from '@/locales'
import { myApi } from '@/utils/api'

const { t } = useI18n()

const loading = ref(true)
const logs = ref<any[]>([])
const modelFilter = ref('')

const pagination = ref({
  page: 1,
  pageSize: 20,
  itemCount: 0,
  showSizePicker: true,
  pageSizes: [20, 50, 100],
})

const columns = computed(() => [
  {
    title: t('time') || 'Time',
    key: 'created_at',
    width: 170,
    render: (row: any) => row.created_at?.replace('T', ' ').slice(0, 19) || '-',
  },
  {
    title: t('model') || 'Model',
    key: 'model',
    width: 180,
    render: (row: any) => h(NTag, { size: 'small', type: 'info' }, () => row.model || '-'),
  },
  {
    title: t('prompt') || 'Prompt',
    key: 'prompt_tokens',
    width: 90,
    render: (row: any) => row.prompt_tokens ?? 0,
  },
  {
    title: t('completion') || 'Completion',
    key: 'completion_tokens',
    width: 100,
    render: (row: any) => row.completion_tokens ?? 0,
  },
  {
    title: t('latency') || 'Latency',
    key: 'latency_ms',
    width: 90,
    render: (row: any) => row.latency_ms == null ? '-' : `${row.latency_ms}ms`,
  },
  {
    title: t('status') || 'Status',
    key: 'success',
    width: 80,
    render: (row: any) => h(NTag, { size: 'small', type: row.success ? 'success' : 'error' }, () => row.success ? 'OK' : 'Fail'),
  },
])

import { h } from 'vue'

async function fetchLogs() {
  loading.value = true
  try {
    const offset = (pagination.value.page - 1) * pagination.value.pageSize
    const params: Record<string, unknown> = {}
    if (modelFilter.value) params.model = modelFilter.value
    const res = await myApi.logs({ ...params, page_size: pagination.value.pageSize, page: Math.floor(offset / pagination.value.pageSize) + 1 })
    logs.value = res?.items || []
    pagination.value.itemCount = res?.total || 0
  } catch {
    /* ignore */
  } finally {
    loading.value = false
  }
}

onMounted(fetchLogs)
</script>

<style scoped>
.logs-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
</style>
