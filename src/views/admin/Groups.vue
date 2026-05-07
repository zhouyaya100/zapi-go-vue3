<template>
  <div class="page-content">
    <div class="groups-view">
      <n-skeleton v-if="loading" type="card" :count="3" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('groups') }}</h2>
          <n-button :type="showAdd ? 'default' : 'primary'" @click="showAdd = !showAdd">{{ showAdd ? t('cancel') : '+ ' + t('addGroup') }}</n-button>
        </div>
        <transition name="expand">
          <n-card v-if="showAdd" class="form-card" size="medium">
            <n-form ref="addFormRef" :model="addForm" :rules="addRules" label-placement="left" label-width="120" inline>
              <n-form-item :label="t('grpName')" path="name"><n-input v-model:value="addForm.name" :placeholder="t('grpNamePh')" /></n-form-item>
              <n-form-item :label="t('comment')" path="comment"><n-input v-model:value="addForm.comment" placeholder="..." /></n-form-item>
              <n-form-item><n-button type="primary" :loading="adding" @click="doAdd">{{ t('addGroup') }}</n-button></n-form-item>
            </n-form>
          </n-card>
        </transition>
        <div v-if="pagedGroups.length > 0" class="group-cards">
          <n-card v-for="group in pagedGroups" :key="group.id" class="group-card" size="small">
            <div class="group-card__header" @click="toggleExpand(group)">
              <div class="group-card__title-row">
                <n-tag size="small" type="default" round>#{{ group.id }}</n-tag>
                <span class="group-card__name">{{ group.name }}</span>
                <n-tag v-if="group.comment" size="small" type="default" round>{{ group.comment }}</n-tag>
                <n-tag size="small" type="info" round>{{ t('userCount') }}: {{ group.user_count ?? 0 }}</n-tag>
                <n-tag :type="rateModeType(group.rate_mode)" size="small" round>{{ t('rateMode') }}: {{ rateModeLabel(group.rate_mode) }}</n-tag>
              </div>
              <span :class="['expand-icon', { 'expand-icon--open': expanded.has(group.id) }]"> ▾ </span>
            </div>
            <transition name="expand">
              <div v-if="expanded.has(group.id)" class="group-card__expanded">
                <n-divider style="margin: 12px 0" />
                <n-form label-placement="left" label-width="140" size="small">
                  <n-form-item :label="t('grpName')"><n-input v-model:value="editForms[group.id].name" style="max-width: 240px" /></n-form-item>
                  <n-form-item :label="t('comment')"><n-input v-model:value="editForms[group.id].comment" style="max-width: 400px" /></n-form-item>
                  <n-form-item :label="t('bindChannels')">
                    <div class="binding-section">
                      <n-spin v-if="channelsLoading" :size="14" />
                      <div v-else-if="channels.length > 0" class="binding-list">
                        <n-checkbox v-for="ch in channels" :key="ch.id" :checked="isChannelBound(group, ch)" @update:checked="v => toggleChannelBinding(group, ch, v)">
                          <span :class="['binding-item', ch.enabled ? 'binding-item--on' : 'binding-item--off']">
                            <span :class="['status-dot', ch.enabled ? 'status-dot--green' : 'status-dot--red']" />
                            {{ ch.name }} <span class="binding-type">{{ ch.type }}</span>
                          </span>
                        </n-checkbox>
                      </div>
                      <span v-else class="binding-empty">{{ t('noChannels') }}</span>
                    </div>
                  </n-form-item>
                  <n-form-item label="⚖️ Upstream Groups">
                    <div class="binding-section">
                      <n-spin v-if="channelsLoading" :size="14" />
                      <div v-else-if="upstreamGroups.length > 0" class="binding-list">
                        <n-checkbox v-for="ug in upstreamGroups" :key="ug.id" :checked="isUpstreamBound(group, ug)" @update:checked="v => toggleUpstreamBinding(group, ug, v)">
                          <span class="binding-item binding-item--violet"> ⚖️ {{ ug.name }} <span class="binding-alias">{{ ug.alias }}</span></span>
                        </n-checkbox>
                      </div>
                      <span v-else class="binding-empty">—</span>
                    </div>
                  </n-form-item>
                  <n-form-item :label="t('rateMode')">
                    <n-radio-group v-model:value="editForms[group.id].rate_mode">
                      <n-radio value="global">RPM/TPM</n-radio>
                      <n-radio value="per_model">{{ t('perModel') || '模型策略' }}</n-radio>
                    </n-radio-group>
                  </n-form-item>
                  <div v-if="editForms[group.id].rate_mode === 'global'" class="form-row">
                    <n-form-item label="RPM" class="form-row-item"><n-input-number v-model:value="editForms[group.id].rpm" :min="-1" placeholder="0" /></n-form-item>
                    <n-form-item label="TPM" class="form-row-item"><n-input-number v-model:value="editForms[group.id].tpm" :min="-1" placeholder="0" /></n-form-item>
                  </div>
                  <n-form-item v-if="editForms[group.id].rate_mode === 'per_model'" :label="t('modelRateLimits')">
                    <n-button size="small" type="primary" ghost @click="openModelRateLimits(group)">{{ modelRateLimitsLabel(group) }}</n-button>
                  </n-form-item>
                </n-form>
                <div class="group-card__actions">
                  <n-button type="primary" size="small" :loading="saving.has(group.id)" @click.stop="saveGroup(group)">{{ t('save') }}</n-button>
                  <n-button size="small" type="error" @click.stop="confirmDeleteGroup(group)">{{ t('delete') }}</n-button>
                </div>
              </div>
            </transition>
          </n-card>
        </div>
        <n-empty v-else :description="t('noGroups')" style="margin-top: 40px" />
        <div v-if="totalPages > 1" class="pagination-wrap">
          <n-pagination v-model:page="currentPage" :page-size="pageSize" :item-count="groups.length" :page-sizes="[5, 10, 20, 50]" size="small" show-size-picker @update:page-size="onPageSizeChange" />
        </div>
      </template>
      <confirm-dialog v-model:show="deleteShow" :title="t('deleteConfirmTitle')" :content="t('deleteConfirmMsg')" danger :confirm-text="t('confirm')" :cancel-text="t('cancel')" @confirm="doDeleteGroup" />
      <model-rate-limits-modal v-model:show="mrlShow" :rate-limits="mrlData" :pool-models="mrlModels" @save="onModelRateLimitsSave" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { NButton, NCard, NTag, NInput, NForm, NFormItem, NInputNumber, NRadioGroup, NRadio, NCheckbox, NDivider, NSpin, NPagination, NEmpty } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { groupApi, channelApi, upstreamGroupApi } from '@/utils/api'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import ModelRateLimitsModal from '@/components/common/ModelRateLimitsModal.vue'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const adding = ref(false)
const showAdd = ref(false)
const groups = ref<any[]>([])
const channels = ref<any[]>([])
const upstreamGroups = ref<any[]>([])
const expanded = ref(new Set<number>())
const saving = ref(new Set<number>())
const channelsLoading = ref(false)
const editForms = reactive<Record<number, any>>({})
const deleteShow = ref(false)
const deleteTarget = ref<any>(null)
const currentPage = ref(1)
const pageSize = ref(10)
const mrlShow = ref(false)
const mrlTarget = ref<any>(null)
const mrlData = computed(() => mrlTarget.value ? parseModelRateLimits(mrlTarget.value.model_rate_limits) : {})
const mrlModels = computed(() => {
  if (!mrlTarget.value) return [] as string[]
  const g = mrlTarget.value
  const pool = new Set<string>()
  if (g.allowed_models) g.allowed_models.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((m: string) => pool.add(m))
  channels.value.forEach((ch: any) => {
    const ag = splitList(ch.allowed_groups)
    if (!ag.includes('__none__') && (ag.length === 0 || ag.includes(g.name)))
      ch.models && ch.models.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((m: string) => pool.add(m))
  })
  upstreamGroups.value.forEach((ug: any) => {
    if (!ug.alias) return
    const ag = splitList(ug.allowed_groups)
    if (!ag.includes('__none__') && (ag.length === 0 || ag.includes(g.name))) pool.add(ug.alias.trim())
  })
  return [...pool].sort()
})

const addForm = reactive({ name: '', comment: '' })
const addRules = { name: { required: true, message: 'Group name is required', trigger: 'blur' } }
const addFormRef = ref<any>(null)

const totalPages = computed(() => Math.ceil(groups.value.length / pageSize.value) || 1)
const pagedGroups = computed(() => { const s = (currentPage.value - 1) * pageSize.value; return groups.value.slice(s, s + pageSize.value) })

function splitList(s?: string) { return (s || '').split(', ').map(x => x.trim()).filter(Boolean) }
function parseModelRateLimits(s?: string) { if (!s) return {}; try { const o = JSON.parse(s); return typeof o === 'object' && o ? o : {} } catch { return {} } }
function rateModeType(m: string) { return m === 'global' ? 'success' : m === 'per_model' ? 'warning' : 'default' }
function rateModeLabel(m: string) { return m === 'global' ? 'RPM/TPM' : m === 'per_model' ? (t('perModel') || '模型策略') : m }
function modelRateLimitsLabel(g: any) {
  if (!g) return 'Click to set'
  try { const o = JSON.parse(g.model_rate_limits || '{}'); const n = Object.keys(o).length; return n > 0 ? `${n} ${t('modelRateLimits')}` : 'Click to set' } catch { return 'Click to set' }
}
function initEditForm(g: any) { if (!editForms[g.id]) editForms[g.id] = { name: g.name || '', comment: g.comment || '', allowed_models: g.allowed_models || '', rate_mode: g.rate_mode || 'global', rpm: g.rpm ?? 0, tpm: g.tpm ?? 0, model_rate_limits: g.model_rate_limits || '' } }
function toggleExpand(g: any) { expanded.value.has(g.id) ? expanded.value.delete(g.id) : (initEditForm(g), expanded.value.add(g.id)) }

function isChannelBound(g: any, ch: any) {
  const ag = splitList(ch.allowed_groups)
  if (ag.includes('__none__')) return false
  return ag.length === 0 || ag.includes(g.name)
}
async function toggleChannelBinding(g: any, ch: any, checked: boolean) {
  let ag = splitList(ch.allowed_groups).filter(x => x !== '__none__')
  if (ag.length === 0) ag = groups.value.map(g => g.name)
  if (checked) { if (!ag.includes(g.name)) ag.push(g.name) } else { ag = ag.filter(n => n !== g.name) }
  if (ag.length === 0) ag = ['__none__']
  try { await channelApi.update(ch.id, { allowed_groups: ag.join(', ') } as any); await fetchChannels() } catch { appStore.toastError('Failed to update channel binding') }
}
function isUpstreamBound(g: any, ug: any) {
  const ag = splitList(ug.allowed_groups)
  if (ag.includes('__none__')) return false
  return ag.length === 0 || ag.includes(g.name)
}
async function toggleUpstreamBinding(g: any, ug: any, checked: boolean) {
  let ag = splitList(ug.allowed_groups).filter(x => x !== '__none__')
  if (ag.length === 0) ag = groups.value.map(g => g.name)
  if (checked) { if (!ag.includes(g.name)) ag.push(g.name) } else { ag = ag.filter(n => n !== g.name) }
  if (ag.length === 0) ag = ['__none__']
  try { await upstreamGroupApi.update(ug.id, { allowed_groups: ag.join(', ') } as any); await fetchUpstreamGroups() } catch { appStore.toastError('Failed to update upstream group binding') }
}

async function fetchGroups() { try { groups.value = await groupApi.list() as any || []; groups.value.forEach(g => { if (!editForms[g.id]) initEditForm(g) }) } catch { appStore.toastError('Failed to load groups') } }
async function fetchChannels() { try { channels.value = await channelApi.list() as any || [] } catch {} }
async function fetchUpstreamGroups() { try { upstreamGroups.value = await upstreamGroupApi.list() as any || [] } catch {} }
async function loadAll() { loading.value = true; try { await Promise.all([fetchGroups(), fetchChannels(), fetchUpstreamGroups()]) } finally { loading.value = false } }

async function doAdd() {
  try { await addFormRef.value?.validate() } catch { return }
  adding.value = true
  try {
    const res = await groupApi.create({ name: addForm.name, comment: addForm.comment, rate_mode: 'global', rpm: 0, tpm: 0, model_rate_limits: '' } as any)
    if (res?.success) { appStore.toastSuccess(t('addGroup')); addForm.name = ''; addForm.comment = ''; showAdd.value = false; await loadAll() }
    else appStore.toastError((res as any)?.detail || 'Add failed')
  } catch { appStore.toastError('Add failed') } finally { adding.value = false }
}

async function saveGroup(g: any) {
  const f = editForms[g.id]; if (!f) return
  saving.value.add(g.id)
  try {
    const data: any = { name: f.name, comment: f.comment, allowed_models: f.allowed_models, rate_mode: f.rate_mode, rpm: f.rpm, tpm: f.tpm }
    data.model_rate_limits = f.rate_mode === 'per_model' ? f.model_rate_limits : ''
    const res = await groupApi.update(g.id, data)
    if (res?.success) { appStore.toastSuccess(t('saved')); await loadAll() } else appStore.toastError((res as any)?.detail || 'Save failed')
  } catch { appStore.toastError('Save failed') } finally { saving.value.delete(g.id) }
}

function confirmDeleteGroup(g: any) { deleteTarget.value = g; deleteShow.value = true }
async function doDeleteGroup() {
  if (!deleteTarget.value) return
  try {
    const res = await groupApi.delete(deleteTarget.value.id)
    if (res?.success) { appStore.toastSuccess(t('deleted')); expanded.value.delete(deleteTarget.value.id); await loadAll() } else appStore.toastError((res as any)?.detail || 'Delete failed')
  } catch { appStore.toastError('Delete failed') } finally { deleteTarget.value = null }
}
function openModelRateLimits(g: any) { mrlTarget.value = g; mrlShow.value = true }
function onModelRateLimitsSave(data: any) {
  if (!mrlTarget.value) return
  const id = mrlTarget.value.id
  if (editForms[id]) editForms[id].model_rate_limits = Object.keys(data).length > 0 ? JSON.stringify(data) : ''
  mrlTarget.value = null
}
function onPageSizeChange(size: number) { pageSize.value = size; currentPage.value = 1 }

onMounted(loadAll)
</script>

<style scoped>
.groups-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.group-cards { display: flex; flex-direction: column; gap: 12px; }
.group-card__header { display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
.group-card__title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.group-card__name { font-weight: 600; font-size: 15px; }
.expand-icon { transition: transform 0.2s; font-size: 14px; }
.expand-icon--open { transform: rotate(180deg); }
.group-card__expanded { margin-top: 8px; }
.group-card__actions { display: flex; gap: 8px; margin-top: 12px; }
.form-card { margin-bottom: 16px; }
.form-row { display: flex; gap: 16px; }
.form-row-item { flex: 1; }
.binding-section { }
.binding-list { display: flex; flex-direction: column; gap: 4px; }
.binding-item { display: inline-flex; align-items: center; gap: 4px; }
.binding-item--on { color: var(--n-success-color); }
.binding-item--off { color: var(--n-error-color); }
.binding-item--violet { color: #8b5cf6; }
.binding-type { font-size: 11px; color: var(--n-text-color-3); }
.binding-alias { font-size: 11px; color: var(--n-text-color-3); }
.binding-empty { color: var(--n-text-color-3); font-size: 13px; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
.status-dot--green { background: #18a058; }
.status-dot--red { background: #d03050; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 16px; }
</style>
