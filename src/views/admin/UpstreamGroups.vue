<template>
  <div class="page-content">
    <div class="upstream-groups-view">
      <n-skeleton v-if="loading" type="card" :count="3" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('upstreamGroups') }}</h2>
          <div class="header-actions"><n-button type="primary" @click="toggleAddForm">{{ showAdd ? t('cancel') : `+ ${t('addUpstreamGroup')}` }}</n-button></div>
        </div>
        <transition name="slide-down">
          <n-card v-if="showAdd" class="form-card" size="medium">
            <n-form ref="formRef" :model="form" :rules="formRules" label-placement="left" label-width="180">
              <n-form-item :label="t('ugName')" path="name"><n-input v-model:value="form.name" :placeholder="t('ugNamePh')" /></n-form-item>
              <n-form-item :label="t('ugAlias')" path="alias"><n-input v-model:value="form.alias" :placeholder="t('ugAliasPh')" /></n-form-item>
              <n-form-item :label="t('ugStrategy')" path="strategy"><n-select v-model:value="form.strategy" :options="strategies" /></n-form-item>
              <div class="form-row">
                <n-form-item :label="t('ugMaxFails')" path="max_fails" class="form-row-item"><n-input-number v-model:value="form.max_fails" :min="0" /></n-form-item>
                <n-form-item :label="t('ugFailTimeout')" path="fail_timeout" class="form-row-item"><n-input-number v-model:value="form.fail_timeout" :min="1" /></n-form-item>
              </div>
              <n-form-item :label="t('ugHealthCheck')"><n-input-number v-model:value="form.health_check_interval" :min="0" /></n-form-item>
              <n-form-item :label="t('allowedGroups')">
                <div class="checkbox-group"><n-checkbox v-for="g in groups" :key="g.id" :checked="form.group_ids.includes(g.id)" @update:checked="v => toggleGroup(g.id, v)">{{ g.name }}</n-checkbox><span v-if="groups.length === 0" class="hint-text">{{ t('noGroupsTip') }}</span></div>
              </n-form-item>
              <n-form-item :label="t('ugChannels')">
                <div class="checkbox-group"><n-checkbox v-for="ch in channels" :key="ch.id" :checked="form.channel_ids.includes(ch.id)" @update:checked="v => toggleChannel(ch.id, v)">{{ ch.name }} <n-tag size="tiny" :type="ch.enabled ? 'success' : 'error'" style="margin-left: 4px">{{ ch.enabled ? t('active') : t('disabled') }}</n-tag></n-checkbox><span v-if="channels.length === 0" class="hint-text">{{ t('noChannels') }}</span></div>
              </n-form-item>
              <n-form-item :label="t('ugRetryOnFail')"><n-switch v-model:value="form.retry_on_fail" /></n-form-item>
              <n-form-item :label="t('enable')"><n-switch v-model:value="form.enabled" /></n-form-item>
              <div class="form-actions"><n-button type="primary" :loading="saving" @click="doSave">{{ editingId ? t('save') : t('addUpstreamGroup') }}</n-button><n-button @click="resetForm">{{ t('cancel') }}</n-button></div>
            </n-form>
          </n-card>
        </transition>
        <div v-if="upstreamGroups.length > 0" class="ug-cards">
          <n-card v-for="ug in upstreamGroups" :key="ug.id" class="ug-card" size="small">
            <div class="ug-card__header">
              <div class="ug-card__title-row">
                <span class="ug-card__name">{{ ug.name }}</span>
                <n-tag size="small" round type="info">{{ ug.alias }}</n-tag>
                <n-tag size="small" round>{{ strategyLabel(ug.strategy) }}</n-tag>
                <n-tag :type="ug.enabled ? 'success' : 'error'" size="small" round>{{ ug.enabled ? t('active') : t('disabled') }}</n-tag>
              </div>
            </div>
            <div class="ug-card__meta">
              <span>{{ t('ugMaxFails') }}: {{ ug.max_fails }}</span>
              <span>{{ t('ugFailTimeout') }}: {{ ug.fail_timeout }}s</span>
              <span>{{ t('ugHealthCheck') }}: {{ ug.health_check_interval }}s</span>
              <span v-if="ug.retry_on_fail" class="retry-label">{{ t('ugRetryOnFail') }}</span>
            </div>
            <div v-if="lbStatus[ug.id]" class="ug-card__lb-status">
              <n-data-table :columns="lbColumns" :data="lbStatus[ug.id].channels" :bordered="false" size="small" :pagination="false" :row-class-name="(r: any) => r.circuit === 'open' ? 'lb-row-open' : ''" />
            </div>
            <div v-else class="ug-card__lb-placeholder"><span class="lb-hint" @click="fetchLBStatus">{{ t('lbStatus') }}</span></div>
            <div class="ug-card__actions">
              <n-button size="tiny" @click="editUG(ug)">{{ t('edit') }}</n-button>
              <n-button size="tiny" type="error" @click="confirmDelete(ug)">{{ t('delete') }}</n-button>
            </div>
          </n-card>
        </div>
        <n-empty v-else :description="t('noGroups')" style="margin-top: 40px" />
      </template>
      <confirm-dialog v-model:show="deleteShow" :title="t('deleteConfirmTitle')" :content="t('deleteConfirmMsg')" danger :confirm-text="t('confirm')" :cancel-text="t('cancel')" @confirm="doDelete" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, h } from 'vue'
import { NButton, NCard, NTag, NInput, NSelect, NInputNumber, NForm, NFormItem, NSwitch, NCheckbox, NDataTable, NEmpty, NSkeleton } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { upstreamGroupApi, channelApi, groupApi, lbApi } from '@/utils/api'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const saving = ref(false)
const showAdd = ref(false)
const editingId = ref<number | null>(null)
const deleteShow = ref(false)
const deleteTarget = ref<any>(null)
const upstreamGroups = ref<any[]>([])
const channels = ref<any[]>([])
const groups = ref<any[]>([])
const lbStatus = ref<Record<number, any>>({})
const lbLoading = ref(false)
const formRef = ref<any>(null)

const form = reactive({ name: '', alias: '', strategy: 'priority', max_fails: 5, fail_timeout: 30, health_check_interval: 60, group_ids: [] as number[], channel_ids: [] as number[], retry_on_fail: false, enabled: true })
const strategies = computed(() => [
  { label: t('stratPriority'), value: 'priority' }, { label: t('stratRoundRobin'), value: 'round_robin' },
  { label: t('stratWeighted'), value: 'weighted' }, { label: t('stratLeastLatency'), value: 'least_latency' },
  { label: t('stratLeastRequests'), value: 'least_requests' },
])
const formRules = { name: { required: true, message: 'Name is required', trigger: 'blur' }, alias: { required: true, message: 'Alias is required', trigger: 'blur' }, strategy: { required: true, message: 'Strategy is required', trigger: 'change' }, max_fails: { type: 'number', required: true, trigger: 'blur' }, fail_timeout: { type: 'number', required: true, trigger: 'blur' } }

function strategyLabel(s: string) { return { priority: t('stratPriority'), round_robin: t('stratRoundRobin'), weighted: t('stratWeighted'), least_latency: t('stratLeastLatency'), least_requests: t('stratLeastRequests') }[s] || s }
function toggleGroup(id: number, checked: boolean) { checked ? form.group_ids.push(id) : form.group_ids = form.group_ids.filter(i => i !== id) }
function toggleChannel(id: number, checked: boolean) { checked ? form.channel_ids.push(id) : form.channel_ids = form.channel_ids.filter(i => i !== id) }
function resetForm() { Object.assign(form, { name: '', alias: '', strategy: 'priority', max_fails: 5, fail_timeout: 30, health_check_interval: 60, group_ids: [], channel_ids: [], retry_on_fail: false, enabled: true }); editingId.value = null; showAdd.value = false }
function toggleAddForm() { if (showAdd.value) resetForm(); else { resetForm(); showAdd.value = true } }
function editUG(ug: any) { editingId.value = ug.id; Object.assign(form, { name: ug.name, alias: ug.alias, strategy: ug.strategy, max_fails: ug.max_fails, fail_timeout: ug.fail_timeout, health_check_interval: ug.health_check_interval, group_ids: (ug.allowed_groups || '').split(',').map(Number).filter((n: number) => !isNaN(n)), channel_ids: (ug.channels || []).map((c: any) => c.id), retry_on_fail: ug.retry_on_fail, enabled: ug.enabled }); showAdd.value = true }
function confirmDelete(ug: any) { deleteTarget.value = ug; deleteShow.value = true }

const lbColumns = computed(() => [
  { title: '', key: 'circuit', width: 36, render: (row: any) => h('span', { class: `circuit-indicator circuit-${row.circuit}` }) },
  { title: t('channelName') || 'Channel', key: 'name', width: 100, render: (row: any) => h('span', { style: 'font-weight:500' }, row.name) },
  { title: t('status') || 'Status', key: 'status', width: 80, render: (row: any) => { const map: Record<string, string> = { healthy: 'success', unhealthy: 'error', standby: 'default', disabled: 'default' }; const label = row.heart_fail_count > 0 ? `⚠️ ${row.status}` : row.status; return h(NTag, { size: 'tiny', type: map[row.status] || 'default', round: true }, () => label) } },
  { title: '💓', key: 'heartbeat', width: 72, align: 'center' as const, render: (row: any) => { const fc = row.heart_fail_count ?? 0; if (fc > 0) return h('span', { style: 'color:var(--n-warning-color);font-weight:600;font-size:12px' }, `⚠️${fc}`); const rt = row.response_time ?? 0; return rt > 0 ? h('span', { style: 'color:var(--n-success-color);font-size:12px' }, `💓${rt}ms`) : h('span', { style: 'color:var(--n-text-color-3);font-size:12px' }, '-') } },
  { title: t('circuitClosed')?.split('/')[0] || 'Circuit', key: 'circuit_label', width: 64, render: (row: any) => { const map: Record<string, string> = { closed: 'success', open: 'error', half_open: 'warning' }; const label = row.circuit === 'closed' ? t('circuitClosed') : row.circuit === 'open' ? t('circuitOpen') : t('circuitHalfOpen'); return h(NTag, { size: 'tiny', type: map[row.circuit] || 'default', round: true }, () => label) } },
  { title: t('activeRequests') || 'Active', key: 'active_requests', width: 60, align: 'center' as const, render: (row: any) => h('span', { style: 'font-variant-numeric:tabular-nums' }, String(row.active_requests ?? 0)) },
  { title: t('totalRequests') || 'Total', key: 'total_requests', width: 60, align: 'center' as const, render: (row: any) => h('span', { style: 'font-variant-numeric:tabular-nums' }, String(row.total_requests ?? 0)) },
  { title: t('successRate') || 'Success', key: 'success_rate', width: 70, align: 'center' as const, render: (row: any) => { const sr = row.success_rate ?? '0%'; return h('span', { style: `font-variant-numeric:tabular-nums;color:${parseFloat(sr) < 90 ? '#d03050' : 'inherit'}` }, sr) } },
  { title: t('avgLatency') || 'Latency', key: 'avg_latency_ms', width: 70, align: 'center' as const, render: (row: any) => { const lat = row.avg_latency_ms ?? row.latency_ms ?? 0; return h('span', { style: `font-variant-numeric:tabular-nums;color:${lat > 3000 ? '#d03050' : lat > 1000 ? '#f0a020' : 'inherit'}` }, lat > 0 ? `${lat}ms` : '-') } },
  { title: t('fails') || 'Fails', key: 'fail_count', width: 50, align: 'center' as const, render: (row: any) => { const fc = row.fail_count ?? 0; return h('span', { style: `font-variant-numeric:tabular-nums;color:${fc > 0 ? '#d03050' : 'inherit'}` }, fc > 0 ? String(fc) : '-') } },
  { title: '', key: 'actions', width: 70, render: (row: any) => (row.circuit === 'open' || row.circuit === 'half_open') ? h(NButton, { size: 'tiny', type: 'warning', onClick: () => resetCircuit(row.id) }, () => t('resetCircuit')) : null },
])

async function loadAll() {
  loading.value = true
  try { const [ug, ch, gr] = await Promise.all([upstreamGroupApi.list(), channelApi.list(), groupApi.list()]); upstreamGroups.value = ug as any || []; channels.value = ch as any || []; groups.value = gr as any || [] }
  catch { appStore.toastError('Failed to load upstream groups') } finally { loading.value = false }
}
async function fetchLBStatus() {
  lbLoading.value = true
  try { const res = await lbApi.status(); if (res.success && (res.data as any)?.groups) { const map: Record<number, any> = {}; (res.data as any).groups.forEach((g: any) => map[g.id] = g); lbStatus.value = map } }
  catch { appStore.toastError('Failed to load LB status') } finally { lbLoading.value = false }
}
async function doSave() {
  try { await formRef.value?.validate() } catch { return }
  saving.value = true
  try {
    const data: any = { name: form.name, alias: form.alias, strategy: form.strategy, max_fails: form.max_fails, fail_timeout: form.fail_timeout, health_check_interval: form.health_check_interval, allowed_groups: form.group_ids.join(','), channel_ids: form.channel_ids, retry_on_fail: form.retry_on_fail, enabled: form.enabled }
    const res = editingId.value ? await upstreamGroupApi.update(editingId.value, data) : await upstreamGroupApi.create(data)
    if (res?.success) { appStore.toastSuccess(editingId.value ? t('saved') : t('addUpstreamGroup')); resetForm(); await loadAll(); await fetchLBStatus() }
    else appStore.toastError((res as any)?.detail || 'Save failed')
  } catch { appStore.toastError('Save failed') } finally { saving.value = false }
}
async function doDelete() {
  if (!deleteTarget.value) return
  try { const res = await upstreamGroupApi.delete(deleteTarget.value.id); if (res?.success) { appStore.toastSuccess(t('delete')); await loadAll(); await fetchLBStatus() } else appStore.toastError((res as any)?.detail || 'Delete failed') }
  catch { appStore.toastError('Delete failed') } finally { deleteTarget.value = null }
}
async function resetCircuit(id: number) {
  try { const res = await lbApi.resetCircuit(id); if (res?.success) { appStore.toastSuccess(t('resetCircuit')); await fetchLBStatus() } else appStore.toastError((res as any)?.detail || 'Reset failed') }
  catch { appStore.toastError('Reset failed') }
}

onMounted(async () => { await loadAll(); await fetchLBStatus() })
</script>

<style scoped>
.upstream-groups-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.header-actions { display: flex; gap: 8px; }
.form-card { margin-bottom: 16px; }
.form-row { display: flex; gap: 16px; }
.form-row-item { flex: 1; }
.form-actions { display: flex; justify-content: flex-end; gap: 8px; }
.checkbox-group { display: flex; flex-wrap: wrap; gap: 8px; }
.hint-text { color: var(--n-text-color-3); font-size: 13px; }
.ug-cards { display: flex; flex-direction: column; gap: 12px; }
.ug-card__header { margin-bottom: 8px; }
.ug-card__title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ug-card__name { font-weight: 600; font-size: 15px; }
.ug-card__meta { display: flex; gap: 12px; font-size: 12px; color: var(--n-text-color-3); margin-bottom: 8px; flex-wrap: wrap; }
.retry-label { color: #f0a020; }
.ug-card__lb-status { margin-bottom: 8px; }
.ug-card__lb-placeholder { text-align: center; padding: 12px; }
.lb-hint { color: var(--n-primary-color); cursor: pointer; text-decoration: underline; }
.ug-card__actions { display: flex; gap: 6px; }
.circuit-indicator { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
.circuit-closed { background: #18a058; }
.circuit-open { background: #d03050; }
.circuit-half-open { background: #f0a020; }
:deep(.lb-row-open) { background: rgba(208, 48, 80, 0.06); }
</style>
