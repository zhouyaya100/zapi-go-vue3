<template>
  <div class="page-content">
    <div class="channels-view">
      <n-skeleton v-if="loading" type="card" :count="4" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('channels') }}</h2>
          <n-button type="primary" @click="toggleAddForm">{{ showAdd ? t('cancel') : `+ ${t('addChannel')}` }}</n-button>
        </div>
        <transition name="slide-down">
          <n-card v-if="showAdd" class="form-card" size="medium">
            <n-form ref="formRef" :model="form" :rules="formRules" label-placement="left" label-width="140">
              <n-form-item :label="t('chName')" path="name"><n-input v-model:value="form.name" :placeholder="t('chNamePh')" /></n-form-item>
              <n-form-item :label="t('chType')" path="type"><n-select v-model:value="form.type" :options="typeOptions" placeholder="Select type" /></n-form-item>
              <n-form-item :label="t('baseUrl')" path="base_url"><n-input v-model:value="form.base_url" placeholder="https://api.openai.com" /></n-form-item>
              <n-form-item label="API Key" path="api_key"><n-input v-model:value="form.api_key" type="password" show-password-on="click" :placeholder="editingId ? t('clickShow') : 'sk-...'" @input="onApiKeyInput" /></n-form-item>
              <n-form-item :label="t('externalModels')" path="models"><n-input v-model:value="form.models" type="textarea" :autosize="{ minRows: 2 }" :placeholder="t('externalModelsTip')" /></n-form-item>
              <n-form-item :label="t('upstreamModels')"><n-input v-model:value="form.upstream_models" type="textarea" :autosize="{ minRows: 2 }" :placeholder="t('upstreamModelsTip')" /></n-form-item>
              <n-form-item :label="t('allowedGroups')">
                <div class="checkbox-group">
                  <n-checkbox v-for="g in groups" :key="g.id" :checked="form.group_ids.includes(g.id)" @update:checked="v => toggleGroup(g.id, v)">{{ g.name }}</n-checkbox>
                  <span v-if="groups.length === 0" class="hint-text">{{ t('noGroupsTip') }}</span>
                </div>
              </n-form-item>
              <div class="form-row">
                <n-form-item :label="t('weight')" path="weight" class="form-row-item"><n-input-number v-model:value="form.weight" :min="0" :max="100" /></n-form-item>
                <n-form-item :label="t('priority')" path="priority" class="form-row-item"><n-input-number v-model:value="form.priority" :min="0" :max="100" /></n-form-item>
              </div>
              <n-form-item :label="t('autoBan')"><n-switch v-model:value="form.auto_ban" /></n-form-item>
              <div class="form-actions">
                <n-button type="primary" :loading="saving" @click="doSave">{{ editingId ? t('save') : t('addChannel') }}</n-button>
                <n-button @click="resetForm">{{ t('cancel') }}</n-button>
              </div>
            </n-form>
          </n-card>
        </transition>
        <div v-if="channels.length > 0" class="channel-cards">
          <n-card v-for="ch in channels" :key="ch.id" :class="['channel-card', { 'channel-card--disabled': !ch.enabled, 'channel-card--fault': ch.enabled && ch.fail_count > 0 }]" size="small">
            <div class="channel-card__header">
              <div class="channel-card__title-row">
                <span class="channel-card__name">{{ ch.name }}</span>
                <n-tag :type="ch.enabled ? 'success' : 'error'" size="small" round>{{ ch.enabled ? t('active') : t('disabled') }}</n-tag>
                <n-tag v-if="ch.enabled && ch.fail_count > 0" type="warning" size="small" round> ⚠️ {{ t('fault') }}</n-tag>
                <n-tag size="small" round type="info">{{ ch.type }}</n-tag>
              </div>
              <div class="channel-card__url">{{ ch.base_url }}</div>
            </div>
            <div class="channel-card__models">
              <n-tag v-for="m in splitModels(ch.models)" :key="m" size="tiny" round style="margin: 2px">{{ m }}</n-tag>
              <span v-if="!ch.models" class="hint-text">{{ t('noModels') }}</span>
            </div>
            <div class="channel-card__meta">
              <span>{{ t('weight') }}: {{ ch.weight }}</span>
              <span>{{ t('priority') }}: {{ ch.priority }}</span>
              <span v-if="ch.auto_ban" class="auto-ban-label">{{ t('autoBan') }}</span>
              <span v-if="ch.enabled && ch.fail_count > 0" class="heartbeat-fault">⚠️ {{ ch.fail_count }} {{ t('fails') }}</span>
              <span v-else-if="ch.response_time != null && ch.response_time > 0" class="heartbeat-latency">💓 {{ ch.response_time }}ms</span>
            </div>
            <div v-if="ch.test_success !== undefined && ch.test_success !== null" class="channel-card__test-result">
              <n-tag :type="ch.test_success ? 'success' : 'error'" size="small">
                <template v-if="ch.test_success">✅ {{ ch.test_latency_ms }}ms</template>
                <template v-else>{{ ch.test_status || '失败' }}</template>
              </n-tag>
            </div>
            <div class="channel-card__actions">
              <n-button size="tiny" :loading="testingId === ch.id" :disabled="testingId === ch.id" @click="testChannel(ch)">{{ testingId === ch.id ? t('testing') : t('test') }}</n-button>
              <n-button size="tiny" :type="ch.enabled ? 'warning' : 'success'" @click="toggleChannel(ch)">{{ ch.enabled ? t('disable') : t('enable') }}</n-button>
              <n-button size="tiny" @click="editChannel(ch)">{{ t('edit') }}</n-button>
              <n-button size="tiny" type="error" @click="confirmDelete(ch)">{{ t('delete') }}</n-button>
            </div>
          </n-card>
        </div>
        <n-empty v-else :description="t('noChannels')" style="margin-top: 40px" />
      </template>
      <confirm-dialog v-model:show="deleteShow" :title="t('deleteConfirmTitle')" :content="t('deleteConfirmMsg')" danger :confirm-text="t('confirm')" :cancel-text="t('cancel')" @confirm="doDelete" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { NButton, NCard, NTag, NInput, NSelect, NInputNumber, NForm, NFormItem, NSwitch, NCheckbox, NEmpty, NSkeleton } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { channelApi, groupApi } from '@/utils/api'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const saving = ref(false)
const showAdd = ref(false)
const editingId = ref<number | null>(null)
const apiKeyChanged = ref(false)
const testingId = ref<number | null>(null)
const deleteShow = ref(false)
const deleteTarget = ref<any>(null)
const channels = ref<any[]>([])
const groups = ref<any[]>([])
const formRef = ref<any>(null)

const form = reactive({ name: '', type: 'openai', base_url: '', api_key: '', models: '', upstream_models: '', group_ids: [] as number[], weight: 1, priority: 1, auto_ban: true })
const typeOptions = [
  { label: 'OpenAI', value: 'openai' }, { label: 'Azure', value: 'azure' }, { label: 'Anthropic', value: 'anthropic' },
  { label: 'Google', value: 'google' }, { label: 'Custom', value: 'custom' }, { label: 'PaLM', value: 'palm' },
  { label: 'API2D', value: 'api2d' }, { label: 'Baidu', value: 'baidu' }, { label: 'Zhipu', value: 'zhipu' },
  { label: 'Ali', value: 'ali' }, { label: 'Xunfei', value: 'xunfei' }, { label: 'AI360', value: 'ai360' },
  { label: 'Tencent', value: 'tencent' }, { label: 'Gemini', value: 'gemini' }, { label: 'Moonshot', value: 'moonshot' },
  { label: 'Baichuan', value: 'baichuan' }, { label: 'Minimax', value: 'minimax' }, { label: 'Mistral', value: 'mistral' },
  { label: 'Cohere', value: 'cohere' }, { label: 'DeepSeek', value: 'deepseek' },
]
const formRules = {
  name: { required: true, message: 'Name is required', trigger: 'blur' },
  type: { required: true, message: 'Type is required', trigger: 'change' },
  base_url: { required: true, message: 'Base URL is required', trigger: 'blur' },
  weight: { type: 'number', required: true, message: 'Weight is required', trigger: 'blur' },
  priority: { type: 'number', required: true, message: 'Priority is required', trigger: 'blur' },
}

function splitModels(s?: string) { return s ? s.split(',').map(x => x.trim()).filter(Boolean) : [] }
function buildModelMapping(models: string, upstream: string) {
  const ml = models.split(',').map(x => x.trim()).filter(Boolean)
  const ul = upstream.split(',').map(x => x.trim()).filter(Boolean)
  if (!ul.length) return ''
  const map: Record<string, string> = {}
  ml.forEach((m, i) => { if (ul[i] && ul[i] !== m) map[m] = ul[i] })
  return Object.keys(map).length ? JSON.stringify(map) : ''
}
function parseModelMapping(models: string, mapping?: string) {
  if (!mapping) return ''
  try { const o = JSON.parse(mapping); return models.split(',').map(m => m.trim()).filter(Boolean).map(m => o[m] || '').join(', ') } catch { return '' }
}
function resetForm() { Object.assign(form, { name: '', type: 'openai', base_url: '', api_key: '', models: '', upstream_models: '', group_ids: [], weight: 1, priority: 1, auto_ban: true }); editingId.value = null; apiKeyChanged.value = false; showAdd.value = false }
function toggleAddForm() { if (showAdd.value) resetForm(); else { resetForm(); showAdd.value = true } }
function onApiKeyInput() { apiKeyChanged.value = true }
function toggleGroup(id: number, checked: boolean) { checked ? form.group_ids.push(id) : form.group_ids = form.group_ids.filter(i => i !== id) }

async function loadAll() {
  loading.value = true
  try { const [ch, gr] = await Promise.all([channelApi.list(), groupApi.list()]); channels.value = ch as any || []; groups.value = gr as any || [] }
  catch { appStore.toastError('Failed to load channels') } finally { loading.value = false }
}

async function doSave() {
  try { await formRef.value?.validate() } catch { return }
  saving.value = true
  try {
    const data: any = { name: form.name, type: form.type, base_url: form.base_url, models: form.models, model_mapping: buildModelMapping(form.models, form.upstream_models), group_ids: form.group_ids, weight: form.weight, priority: form.priority, auto_ban: form.auto_ban }
    if (!editingId.value || apiKeyChanged.value) data.api_key = form.api_key
    const res = editingId.value ? await channelApi.update(editingId.value, data) : await channelApi.create(data)
    if (res?.success) { appStore.toastSuccess(editingId.value ? t('saved') : t('addChannel')); resetForm(); await loadAll() }
    else appStore.toastError((res as any)?.detail || 'Save failed')
  } catch { appStore.toastError('Save failed') } finally { saving.value = false }
}

function editChannel(ch: any) {
  editingId.value = ch.id
  Object.assign(form, { name: ch.name, type: ch.type, base_url: ch.base_url, api_key: '', models: ch.models || '', upstream_models: parseModelMapping(ch.models, ch.model_mapping), group_ids: (ch.allowed_groups || '').split(',').map(Number).filter((n: number) => !isNaN(n)), weight: ch.weight, priority: ch.priority, auto_ban: ch.auto_ban })
  apiKeyChanged.value = false; showAdd.value = true
}

async function toggleChannel(ch: any) {
  try {
    const res = await channelApi.update(ch.id, { status: ch.enabled ? 0 : 1 } as any)
    if (res?.success) { ch.enabled = !ch.enabled; appStore.toastSuccess(ch.enabled ? t('enable') : t('disable')) }
    else appStore.toastError((res as any)?.detail || 'Toggle failed')
  } catch { appStore.toastError('Toggle failed') }
}

async function testChannel(ch: any) {
  testingId.value = ch.id; ch.test_success = undefined; ch.test_latency_ms = undefined; ch.test_status = undefined
  try {
    const res = await channelApi.test(ch.id) as any
    if (res) { ch.test_success = res.success; ch.test_latency_ms = res.latency_ms; ch.test_status = res.status; res.success ? appStore.toastSuccess(`✅ ${res.status || 'OK'} - ${res.latency_ms}ms`) : appStore.toastError(res.status || res.error || 'Test failed') }
    else { ch.test_success = false; appStore.toastError('Test failed') }
  } catch { ch.test_success = false; appStore.toastError('Test failed') } finally { testingId.value = null }
}

function confirmDelete(ch: any) { deleteTarget.value = ch; deleteShow.value = true }
async function doDelete() {
  if (!deleteTarget.value) return
  try {
    const res = await channelApi.delete(deleteTarget.value.id)
    if (res?.success) { appStore.toastSuccess(t('delete')); await loadAll() } else appStore.toastError((res as any)?.detail || 'Delete failed')
  } catch { appStore.toastError('Delete failed') } finally { deleteTarget.value = null }
}

onMounted(loadAll)
</script>

<style scoped>
.channels-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.form-card { margin-bottom: 16px; }
.form-row { display: flex; gap: 16px; }
.form-row-item { flex: 1; }
.form-actions { display: flex; justify-content: flex-end; gap: 8px; }
.checkbox-group { display: flex; flex-wrap: wrap; gap: 8px; }
.hint-text { color: var(--n-text-color-3); font-size: 13px; }
.channel-cards { display: flex; flex-direction: column; gap: 12px; }
.channel-card { transition: box-shadow 0.2s; }
.channel-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
.channel-card--disabled { opacity: 0.6; }
.channel-card--fault { border-left: 3px solid #f0a020; }
.channel-card__header { margin-bottom: 8px; }
.channel-card__title-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.channel-card__name { font-weight: 600; font-size: 15px; }
.channel-card__url { font-size: 12px; color: var(--n-text-color-3); margin-top: 4px; }
.channel-card__models { display: flex; flex-wrap: wrap; gap: 0; margin: 8px 0; }
.channel-card__meta { display: flex; gap: 12px; font-size: 12px; color: var(--n-text-color-3); margin-bottom: 8px; flex-wrap: wrap; }
.auto-ban-label { color: #f0a020; }
.heartbeat-fault { color: #d03050; }
.heartbeat-latency { color: #18a058; }
.channel-card__test-result { margin-bottom: 8px; }
.channel-card__actions { display: flex; gap: 6px; flex-wrap: wrap; }
</style>
