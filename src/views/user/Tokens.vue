<template>
  <div class="my-tokens-view">
    <n-spin :show="loading">
      <div v-if="!loading">
        <div class="view-header">
          <h2 class="view-title">{{ t('myTokens') }}</h2>
          <n-space :size="12" align="center">
            <n-input
              v-model:value="searchQuery"
              :placeholder="t('searchPlaceholder')"
              clearable
              size="small"
              style="width: 240px"
            />
            <n-button v-if="canCreate" type="primary" @click="toggleCreateForm">
              {{ showCreateForm ? t('cancel') : `+ ${t('createToken')}` }}
            </n-button>
          </n-space>
        </div>

        <!-- Summary Bar -->
        <div class="summary-bar">
          <div class="summary-item">
            <span class="summary-label">{{ t('tkName') }}</span>
            <span class="summary-value">{{ tokens.length }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('tokenUsageQuota') }}</span>
            <span class="summary-value">{{ totalUsed }} / {{ totalLimit }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">{{ t('allowedModels') }}</span>
            <span class="summary-value">
              <template v-if="allModelTags.length === 0">
                <n-tag size="small" type="info" round>{{ t('allModels') }}</n-tag>
              </template>
              <template v-else>
                <n-tag v-for="m in allModelTags.slice(0, 5)" :key="m" size="small" type="info" round class="summary-model-tag">{{ m }}</n-tag>
                <n-tag v-if="allModelTags.length > 5" size="small" round>+{{ allModelTags.length - 5 }}</n-tag>
              </template>
            </span>
          </div>
        </div>

        <!-- Create Token Form -->
        <transition name="slide-down">
          <n-card v-if="showCreateForm && canCreate" class="form-card" size="medium">
            <n-form ref="createFormRef" :model="createForm" :rules="createRules" label-placement="left" label-width="120">
              <n-form-item :label="t('tokenName')" path="name">
                <n-input v-model:value="createForm.name" :placeholder="t('tokenNamePh')" :maxlength="64" />
              </n-form-item>
              <n-form-item :label="t('allowedModels')" path="models">
                <model-multi-select v-model="createForm.models" :all-models="allModels" />
              </n-form-item>
              <n-form-item :label="t('quota')" path="quota_limit">
                <n-input-number v-model:value="createForm.quota_limit" :min="-1" :placeholder="t('quotaPh')" style="width: 200px">
                  <template #suffix><span style="color: var(--n-text-color-3)">(-1 = ∞)</span></template>
                </n-input-number>
              </n-form-item>
              <n-form-item :label="t('expireAt')" path="expires_at">
                <n-date-picker v-model:value="createForm.expires_at" type="datetime" clearable :placeholder="t('expireAtPh')" style="width: 300px" />
              </n-form-item>
              <n-form-item>
                <n-space>
                  <n-button type="primary" :loading="creating" @click="handleCreateToken">{{ t('createToken') }}</n-button>
                  <n-button @click="showCreateForm = false">{{ t('cancel') }}</n-button>
                </n-space>
              </n-form-item>
            </n-form>
          </n-card>
        </transition>

        <!-- New Token Card -->
        <transition name="slide-down">
          <n-card v-if="newTokenKey" class="new-token-card" size="small">
            <div class="new-token-body">
              <span class="new-token-label">{{ t('tokenCreated') }}</span>
              <div class="new-token-key-row">
                <code class="new-token-key">{{ showNewToken ? newTokenKey : maskKey(newTokenKey) }}</code>
                <n-button size="small" quaternary circle @click="showNewToken = !showNewToken">
                  <template #icon>
                    <svg v-if="showNewToken" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </template>
                </n-button>
                <n-button size="small" type="primary" secondary @click="copyNewToken">
                  <template #icon>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </template>
                  {{ t('copy') }}
                </n-button>
              </div>
              <p class="new-token-hint">{{ t('tokenKeyHint') }}</p>
            </div>
          </n-card>
        </transition>

        <!-- Token List -->
        <div v-if="pagedTokens.length > 0" class="token-list">
          <n-card v-for="token in pagedTokens" :key="token.id" class="token-card" size="small">
            <div class="token-card__body">
              <div class="token-card__info">
                <div class="token-card__name">
                  <span class="token-name">{{ token.name }}</span>
                  <n-tag :type="token.enabled ? 'success' : 'error'" size="small" round>{{ token.enabled ? t('enabled') : t('disabled') }}</n-tag>
                  <n-tag v-if="!token.models || token.models.trim() === ''" size="small" type="info" round>{{ t('allModels') }}</n-tag>
                </div>
                <div class="token-card__key-row">
                  <span class="token-key-label">Key:</span>
                  <code class="token-key">{{ revealedKeys.has(token.id) ? token.key : maskKey(token.key) }}</code>
                  <n-button size="small" quaternary circle @click="toggleReveal(token)">
                    <template #icon>
                      <svg v-if="revealedKeys.has(token.id)" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    </template>
                  </n-button>
                  <n-button size="small" quaternary circle @click="copyTokenKey(token)">
                    <template #icon>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    </template>
                  </n-button>
                </div>

                <div class="token-card__models-row">
                  <span class="meta-label">{{ t('allowedModels') }}:</span>
                  <div v-if="editingModelId === token.id" class="models-edit-inline">
                    <model-multi-select v-model="editModelsValue" :all-models="allModels" />
                    <n-space style="margin-top: 8px">
                      <n-button size="small" type="primary" @click="saveModels(token)">{{ t('save') }}</n-button>
                      <n-button size="small" @click="cancelModels">{{ t('cancel') }}</n-button>
                    </n-space>
                  </div>
                  <div v-else class="models-display">
                    <n-tag v-if="!token.models || token.models.trim() === ''" size="small" type="info" round>{{ t('allModels') }}</n-tag>
                    <template v-else>
                      <n-tag v-for="m in token.models.split(',').map((s: string) => s.trim()).filter(Boolean).slice(0, 5)" :key="m" size="small" round class="model-tag-inline">{{ m }}</n-tag>
                      <n-tag v-if="token.models.split(',').filter((s: string) => s.trim()).length > 5" size="small" round> +{{ token.models.split(',').filter((s: string) => s.trim()).length - 5 }}</n-tag>
                    </template>
                    <n-button size="tiny" quaternary @click="startEditModels(token)"> ✏️ </n-button>
                  </div>
                </div>

                <div class="token-card__quota-row">
                  <span class="meta-label">{{ t('quota') }}:</span>
                  <span class="quota-text">{{ formatBigInt(token.quota_used) }} / {{ token.quota_limit === -1 ? '∞' : formatBigInt(token.quota_limit) }}</span>
                  <n-progress
                    v-if="token.quota_limit !== -1"
                    :percentage="getQuotaPercent(token)"
                    :height="6"
                    :border-radius="3"
                    indicator-placement="none"
                    :status="getQuotaStatus(token)"
                    style="width: 120px; margin-left: 8px"
                  />
                  <span v-if="token.quota_limit !== -1" class="quota-remaining">{{ t('quotaRemaining') }}: {{ getRemaining(token) }}</span>
                </div>

                <div v-if="token.created_at" class="token-card__meta">
                  <span class="meta-item">{{ t('createdAt') }}: {{ formatDate(token.created_at) }}</span>
                </div>
              </div>

              <div class="token-card__actions">
                <n-switch :value="token.enabled" size="small" @update:value="() => toggleEnabled(token)">
                  <template #checked>{{ t('enable') }}</template>
                  <template #unchecked>{{ t('disable') }}</template>
                </n-switch>
                <n-button size="small" type="primary" ghost @click="openRecharge(token)"> + {{ t('recharge') }}</n-button>
                <n-button size="small" type="error" ghost @click="openDelete(token)"> 🗑 {{ t('delete') }}</n-button>
              </div>
            </div>
          </n-card>
        </div>

        <n-empty v-else :description="t('noTokens')" style="margin-top: 40px" />

        <div v-if="totalPages > 1" class="pagination-wrap">
          <n-pagination
            v-model:page="currentPage"
            :page-count="totalPages"
            :page-size="pageSize"
            show-size-picker
            :page-sizes="[10, 20, 50]"
            @update:page-size="onPageSizeChange"
          />
        </div>
      </div>
    </n-spin>

    <!-- Recharge Modal -->
    <amount-modal
      v-model:show="showRecharge"
      :title="t('rechargeTk')"
      :min="1"
      @confirm="confirmRecharge"
      @cancel="showRecharge = false"
    />

    <!-- Delete Confirm -->
    <confirm-dialog
      v-model:show="showDelete"
      :title="t('deleteConfirmTitle')"
      :content="t('deleteConfirmMsg')"
      :danger="true"
      :confirm-text="t('confirm')"
      :cancel-text="t('cancel')"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  NSpin, NInput, NButton, NSpace, NTag, NCard, NForm, NFormItem,
  NInputNumber, NDatePicker, NProgress, NSwitch, NPagination
} from 'naive-ui'
import { useI18n } from '@/locales'
import { myApi, settingsApi } from '@/utils/api'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import ModelMultiSelect from '@/components/common/ModelMultiSelect.vue'
import AmountModal from '@/components/common/AmountModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const { t } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()
const route = useRoute()

const loading = ref(true)
const creating = ref(false)
const tokens = ref<any[]>([])
const allModels = ref<string[]>([])
const revealedKeys = ref(new Set<number>())
const searchQuery = ref('')

const showCreateForm = ref(false)
const createForm = ref({
  name: '',
  quota_limit: -1,
  models: '',
  expires_at: null as number | null,
})
const createRules = { name: { required: true, message: 'Token name is required', trigger: 'blur' } }
const createFormRef = ref<any>(null)

const newTokenKey = ref('')
const showNewToken = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)

const showRecharge = ref(false)
const rechargeToken = ref<any>(null)
const showDelete = ref(false)
const deleteToken = ref<any>(null)

const editingModelId = ref<number | null>(null)
const editModelsValue = ref('')

const canCreate = computed(() => {
  const user = authStore.currentUser
  if (!user) return false
  if (user.role === 'admin' || user.role === 'operator') return true
  return user.can_create_token !== false
})

function bigIntSub(a: any, b: any): string {
  const sa = a == null ? '0' : String(a)
  const sb = b == null ? '0' : String(b)
  try {
    return (BigInt(sa) - BigInt(sb)).toString()
  } catch {
    return String((Number(sa) || 0) - (Number(sb) || 0))
  }
}

function formatBigInt(val: any): string {
  if (val == null) return '0'
  const s = String(val)
  const n = Number(s)
  if (isNaN(n)) return s
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString()
}

const totalUsed = computed(() => {
  let sum = BigInt(0)
  for (const tk of tokens.value) {
    const used = tk.quota_used !== undefined && tk.quota_used !== null ? String(tk.quota_used) : '0'
    try { sum += BigInt(used) } catch { sum += BigInt(0) }
  }
  return formatBigInt(sum.toString())
})

const totalLimit = computed(() => {
  let hasUnlimited = false
  let sum = BigInt(0)
  for (const tk of tokens.value) {
    if (tk.quota_limit === -1) { hasUnlimited = true; continue }
    try { sum += BigInt(String(tk.quota_limit)) } catch { /* skip */ }
  }
  return hasUnlimited ? '∞' : formatBigInt(sum.toString())
})

const allModelTags = computed(() => {
  const set = new Set<string>()
  for (const tk of tokens.value) {
    if (tk.models && tk.models.trim() !== '') {
      for (const m of tk.models.split(',')) {
        const trimmed = m.trim()
        if (trimmed) set.add(trimmed)
      }
    }
  }
  return Array.from(set).sort()
})

const filteredTokens = computed(() => {
  if (!searchQuery.value) return tokens.value
  const q = searchQuery.value.toLowerCase()
  return tokens.value.filter((tk: any) => {
    const nameMatch = tk.name?.toLowerCase().includes(q)
    const keyMatch = tk.key?.toLowerCase().includes(q)
    return nameMatch || keyMatch
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredTokens.value.length / pageSize.value)))
const pagedTokens = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTokens.value.slice(start, start + pageSize.value)
})

function maskKey(key: string): string {
  if (!key) return ''
  if (key.length <= 8) return '****'
  return '****' + key.slice(-4)
}

function getQuotaPercent(tk: any): number {
  if (tk.quota_limit === -1) return 0
  const used = Number(tk.quota_used) || 0
  const limit = Number(tk.quota_limit) || 1
  if (limit <= 0) return 0
  return Math.min(100, Math.round(used / limit * 100))
}

function getQuotaStatus(tk: any): string {
  const pct = getQuotaPercent(tk)
  if (pct >= 90) return 'error'
  if (pct >= 70) return 'warning'
  return 'success'
}

function getRemaining(tk: any): string {
  if (tk.quota_limit === -1) return '∞'
  return formatBigInt(bigIntSub(tk.quota_limit, tk.quota_used))
}

function formatDate(dt: string): string {
  try { return new Date(dt).toLocaleDateString() } catch { return dt }
}

function toggleReveal(tk: any) {
  const newSet = new Set(revealedKeys.value)
  if (newSet.has(tk.id)) newSet.delete(tk.id)
  else newSet.add(tk.id)
  revealedKeys.value = newSet
}

async function copyTokenKey(tk: any) {
  try {
    await navigator.clipboard.writeText(tk.key)
    appStore.toastSuccess(t('copied'))
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = tk.key
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      appStore.toastSuccess(t('copied'))
    } catch { appStore.toastError(t('copyFailed')) }
  }
}

async function copyNewToken() {
  try {
    await navigator.clipboard.writeText(newTokenKey.value)
    appStore.toastSuccess(t('copied'))
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = newTokenKey.value
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      appStore.toastSuccess(t('copied'))
    } catch { appStore.toastError(t('copyFailed')) }
  }
}

function startEditModels(tk: any) {
  editingModelId.value = tk.id
  editModelsValue.value = tk.models || ''
}

function cancelModels() {
  editingModelId.value = null
  editModelsValue.value = ''
}

async function saveModels(tk: any) {
  try {
    const res = await myApi.updateToken(tk.id, { models: editModelsValue.value })
    if (res?.success) {
      appStore.toastSuccess(t('saved'))
      editingModelId.value = null
      editModelsValue.value = ''
      await loadTokens()
    } else {
      appStore.toastError((res as any)?.detail || 'Update failed')
    }
  } catch {
    appStore.toastError('Update failed')
  }
}

function toggleCreateForm() {
  showCreateForm.value = !showCreateForm.value
  if (showCreateForm.value) {
    createForm.value = { name: '', quota_limit: -1, models: '', expires_at: null }
  }
}

async function loadTokens() {
  loading.value = true
  try {
    const res = await myApi.tokens()
    tokens.value = (res as any)?.data || res || []
  } catch {
    appStore.toastError('Failed to load tokens')
  } finally {
    loading.value = false
  }
}

async function loadAllModels() {
  try {
    const res = await settingsApi.public()
    if (res?.data && (res.data as any).all_models) {
      allModels.value = (res.data as any).all_models
    }
  } catch { /* ignore */ }
}

async function handleCreateToken() {
  try { await createFormRef.value?.validate() } catch { return }
  creating.value = true
  try {
    const data: any = {
      name: createForm.value.name,
      models: createForm.value.models,
      quota_limit: createForm.value.quota_limit,
    }
    if (createForm.value.expires_at) {
      data.expires_at = new Date(createForm.value.expires_at).toISOString()
    }
    const res = await myApi.createToken(data)
    if (res?.success && (res as any).data?.key) {
      appStore.toastSuccess(t('tokenCreated'))
      newTokenKey.value = (res as any).data.key
      showNewToken.value = false
      showCreateForm.value = false
      createForm.value = { name: '', quota_limit: -1, models: '', expires_at: null }
      await loadTokens()
    } else {
      appStore.toastError((res as any)?.detail || 'Create failed')
    }
  } catch {
    appStore.toastError('Create failed')
  } finally {
    creating.value = false
  }
}

async function toggleEnabled(tk: any) {
  try {
    const res = await myApi.updateToken(tk.id, { enabled: !tk.enabled })
    if (res?.success) {
      appStore.toastSuccess(tk.enabled ? t('disabled') : t('enabled'))
      await loadTokens()
    } else {
      appStore.toastError((res as any)?.detail || 'Toggle failed')
    }
  } catch {
    appStore.toastError('Toggle failed')
  }
}

function openRecharge(tk: any) {
  rechargeToken.value = tk
  showRecharge.value = true
}

async function confirmRecharge(amount: number) {
  if (!rechargeToken.value) return
  try {
    const res = await myApi.recharge(rechargeToken.value.id, amount)
    if (res?.success) {
      appStore.toastSuccess(t('rechargeSuccess'))
      await loadTokens()
    } else {
      appStore.toastError((res as any)?.detail || 'Recharge failed')
    }
  } catch {
    appStore.toastError('Recharge failed')
  }
  showRecharge.value = false
}

function openDelete(tk: any) {
  deleteToken.value = tk
  showDelete.value = true
}

async function confirmDelete() {
  if (!deleteToken.value) return
  try {
    const res = await myApi.deleteToken(deleteToken.value.id)
    if (res?.success) {
      appStore.toastSuccess(t('deleted'))
      await loadTokens()
    } else {
      appStore.toastError((res as any)?.detail || 'Delete failed')
    }
  } catch {
    appStore.toastError('Delete failed')
  } finally {
    deleteToken.value = null
  }
}

function onPageSizeChange(size: number) {
  pageSize.value = size
  currentPage.value = 1
}

onMounted(async () => {
  await Promise.all([loadTokens(), loadAllModels()])
  const search = (route as any).query?.search
  if (search) {
    searchQuery.value = search
    appStore.setGlobalSearchQuery('')
  }
})
</script>

<style scoped>
.my-tokens-view { width: 100%; min-width: 0; }
.view-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.view-title { font-size: 22px; font-weight: 700; color: var(--n-text-color); margin: 0; }
.summary-bar { display: flex; flex-wrap: wrap; gap: 24px; background: var(--n-color); border: 1px solid var(--n-border-color); border-radius: 12px; padding: 16px 20px; margin-bottom: 16px; }
.summary-item { display: flex; flex-direction: column; gap: 4px; }
.summary-label { font-size: 12px; color: var(--n-text-color-3); }
.summary-value { font-size: 16px; font-weight: 600; color: var(--n-text-color); display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.summary-model-tag { margin: 2px; }
.form-card { margin-bottom: 16px; border-radius: 10px; }
.new-token-card { margin-bottom: 16px; border-radius: 10px; border: 2px solid #18a058; }
.new-token-body { display: flex; flex-direction: column; gap: 8px; }
.new-token-label { font-weight: 600; color: #18a058; }
.new-token-key-row { display: flex; align-items: center; gap: 8px; }
.new-token-key { font-family: monospace; font-size: 14px; background: var(--n-color-embedded); padding: 6px 12px; border-radius: 6px; flex: 1; word-break: break-all; }
.new-token-hint { font-size: 12px; color: #f0a020; margin: 4px 0 0; }
.token-list { display: flex; flex-direction: column; gap: 12px; }
.token-card { border-radius: 10px; transition: transform 0.2s, box-shadow 0.2s; }
.token-card:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.token-card__body { display: flex; justify-content: space-between; gap: 16px; }
.token-card__info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.token-card__name { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.token-name { font-weight: 600; font-size: 15px; color: var(--n-text-color); }
.token-card__key-row { display: flex; align-items: center; gap: 6px; }
.token-key-label { font-size: 12px; color: var(--n-text-color-3); }
.token-key { font-family: monospace; font-size: 12px; background: var(--n-color-embedded); padding: 2px 8px; border-radius: 4px; }
.token-card__models-row { display: flex; align-items: flex-start; gap: 6px; flex-wrap: wrap; }
.meta-label { font-size: 13px; color: var(--n-text-color-3); white-space: nowrap; }
.models-edit-inline { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.models-display { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.model-tag-inline { margin: 1px; }
.token-card__quota-row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.quota-text { font-size: 13px; color: var(--n-text-color-2); }
.quota-remaining { font-size: 12px; color: var(--n-text-color-3); margin-left: 4px; }
.token-card__meta { font-size: 12px; color: var(--n-text-color-3); }
.meta-item { }
.token-card__actions { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; flex-shrink: 0; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 24px; }
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.25s ease; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; max-height: 0; overflow: hidden; }
.slide-down-enter-to, .slide-down-leave-from { opacity: 1; max-height: 400px; }
@media (max-width: 700px) {
  .token-card__body { flex-direction: column; }
  .token-card__actions { flex-direction: row; flex-wrap: wrap; align-items: center; }
}
</style>
