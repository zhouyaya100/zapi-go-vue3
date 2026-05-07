<template>
  <div class="page-content">
    <div class="tokens-view">
      <n-skeleton v-if="loading" type="table" :count="5" />
      <template v-else>
        <div class="view-header">
          <h2 class="view-title">{{ t('tokens') }}</h2>
          <n-input v-model:value="searchQuery" :placeholder="t('searchPlaceholder')" clearable size="small" style="width: 240px" />
        </div>
        <div v-if="pagedTokens.length > 0" class="token-list">
          <n-card v-for="token in pagedTokens" :key="token.id" class="token-card" size="small">
            <div class="token-card__body">
              <div class="token-card__info">
                <div class="token-card__name">
                  <span class="token-name">{{ token.name }}</span>
                  <n-tag v-if="token.username" size="small" type="info" round>{{ token.username }}</n-tag>
                  <n-tag :type="token.enabled ? 'success' : 'error'" size="small" round>{{ token.enabled ? t('enabled') : t('disabled') }}</n-tag>
                </div>
                <div class="token-card__key-row">
                  <span class="token-key-label">Key:</span>
                  <code :class="['token-key', { 'token-key--clickable': !revealedKeys.has(token.id) }]" @click="revealKey(token)">{{ revealedKeys.has(token.id) ? token.key : maskKey(token.key) }}</code>
                  <n-button size="small" quaternary circle @click="copyKey(token)">
                    <template #icon>📋</template>
                  </n-button>
                  <n-button size="small" quaternary circle @click="toggleKeyVisibility(token)">
                    <template #icon>{{ revealedKeys.has(token.id) ? '🙈' : '👁' }}</template>
                  </n-button>
                </div>
                <div class="token-card__meta">
                  <span class="meta-item">{{ t('quota') }}: {{ formatNum(token.quota_used) }} / {{ token.quota_limit === -1 ? '∞' : formatNum(token.quota_limit) }}</span>
                  <span v-if="token.created_at" class="meta-item">{{ t('createdAt') }}: {{ formatDate(token.created_at) }}</span>
                </div>
              </div>
              <div class="token-card__actions">
                <n-button size="small" :type="token.enabled ? 'warning' : 'success'" @click="toggleToken(token)">{{ token.enabled ? t('disable') : t('enable') }}</n-button>
                <n-button size="small" type="primary" ghost @click="openRecharge(token)">+ {{ t('recharge') }}</n-button>
                <n-button size="small" type="info" ghost @click="setUnlimited(token)">∞ {{ t('setUnlimited') }}</n-button>
                <n-button size="small" type="default" ghost @click="openEdit(token)">✏️ {{ t('edit') }}</n-button>
                <n-button size="small" type="error" ghost @click="confirmDelete(token)">🗑 {{ t('delete') }}</n-button>
              </div>
            </div>
          </n-card>
        </div>
        <n-empty v-else :description="t('noTokens')" style="margin-top: 40px" />
        <div v-if="totalPages > 1" class="pagination-wrap">
          <n-pagination v-model:page="currentPage" :page-count="totalPages" :page-size="pageSize" show-size-picker :page-sizes="[10, 20, 50]" @update:page-size="onPageSizeChange" />
        </div>
      </template>
      <amount-modal v-model:show="rechargeShow" :title="t('recharge')" :min="1" @confirm="doRecharge" @cancel="rechargeShow = false" />
      <confirm-dialog v-model:show="deleteShow" :title="t('deleteConfirmTitle')" :content="t('deleteConfirmMsg')" danger :confirm-text="t('confirm')" :cancel-text="t('cancel')" @confirm="doDelete" />
      <n-modal v-model:show="editShow" preset="card" :title="t('editToken')" style="max-width: 560px" :mask-closable="false">
        <div style="display: flex; flex-direction: column; gap: 16px">
          <div>
            <div style="margin-bottom: 6px; font-weight: 600">{{ t('allowedModels') }}</div>
            <model-multi-select v-model="editModels" :all-models="allModels" />
          </div>
          <div>
            <div style="margin-bottom: 6px; font-weight: 600">{{ t('quotaLimit') }}</div>
            <n-input-number v-model:value="editQuota" :min="-1" :placeholder="t('quotaLimit')" style="width: 100%">
              <template #suffix><span style="font-size: 12px; color: #999">-1 = ∞</span></template>
            </n-input-number>
          </div>
        </div>
        <template #footer>
          <div style="display: flex; justify-content: flex-end; gap: 8px">
            <n-button @click="editShow = false">{{ t('cancel') }}</n-button>
            <n-button type="primary" :loading="editSaving" @click="doEdit">{{ t('save') }}</n-button>
          </div>
        </template>
      </n-modal>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NInput, NButton, NCard, NTag, NEmpty, NPagination, NModal, NInputNumber } from 'naive-ui'
import { useI18n } from '@/locales'
import { useAppStore } from '@/stores/app'
import { useRoute } from 'vue-router'
import { tokenApi, settingsApi } from '@/utils/api'
import AmountModal from '@/components/common/AmountModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import ModelMultiSelect from '@/components/common/ModelMultiSelect.vue'

const { t } = useI18n()
const appStore = useAppStore()
const route = useRoute()

const loading = ref(true)
const tokens = ref<any[]>([])
const revealedKeys = ref(new Set<number>())
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const rechargeShow = ref(false)
const rechargeTarget = ref<any>(null)
const deleteShow = ref(false)
const deleteTarget = ref<any>(null)
const editShow = ref(false)
const editSaving = ref(false)
const editTarget = ref<any>(null)
const editModels = ref('')
const editQuota = ref(0)
const allModels = ref<string[]>([])

const filteredTokens = computed(() => {
  if (!searchQuery.value) return tokens.value
  const q = searchQuery.value.toLowerCase()
  return tokens.value.filter(t => t.name?.toLowerCase().includes(q) || t.key?.toLowerCase().includes(q) || t.username?.toLowerCase().includes(q))
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredTokens.value.length / pageSize.value)))
const pagedTokens = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTokens.value.slice(start, start + pageSize.value)
})

function maskKey(key: string) { return !key || key.length <= 8 ? '****' : key.slice(0, 6) + '...' + key.slice(-4) }
function formatNum(v: any) {
  if (v == null) return '0'
  const n = typeof v === 'string' ? parseInt(v, 10) : v
  if (isNaN(n)) return String(v)
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return n.toLocaleString()
}
function formatDate(d: string) { try { return new Date(d).toLocaleDateString() } catch { return d } }
function revealKey(token: any) { revealedKeys.value.add(token.id) }
function toggleKeyVisibility(token: any) { revealedKeys.value.has(token.id) ? revealedKeys.value.delete(token.id) : revealedKeys.value.add(token.id) }
async function copyKey(token: any) { try { await navigator.clipboard.writeText(token.key); appStore.toastSuccess(t('copied')) } catch { appStore.toastError(t('copyFailed')) } }

async function fetchTokens() {
  loading.value = true
  try { tokens.value = await tokenApi.list() as any || [] } catch { appStore.toastError('Failed to load tokens') } finally { loading.value = false }
}
async function toggleToken(token: any) {
  try {
    const res = await tokenApi.update(token.id, { status: token.enabled ? 0 : 1 } as any)
    if (res?.success) { appStore.toastSuccess(token.enabled ? t('disabled') : t('enabled')); await fetchTokens() }
    else appStore.toastError((res as any)?.detail || 'Toggle failed')
  } catch { appStore.toastError('Toggle failed') }
}
function openRecharge(token: any) { rechargeTarget.value = token; rechargeShow.value = true }
async function doRecharge(amount: number) {
  if (!rechargeTarget.value) return
  try {
    const res = await tokenApi.recharge(rechargeTarget.value.id, amount)
    if (res?.success) { appStore.toastSuccess(t('rechargeSuccess')); await fetchTokens() } else appStore.toastError((res as any)?.detail || 'Recharge failed')
  } catch { appStore.toastError('Recharge failed') }
  rechargeShow.value = false
}
async function setUnlimited(token: any) {
  try {
    const res = await tokenApi.setUnlimited(token.id, true)
    if (res?.success) { appStore.toastSuccess(t('setUnlimited')); await fetchTokens() } else appStore.toastError((res as any)?.detail || 'Set unlimited failed')
  } catch { appStore.toastError('Set unlimited failed') }
}
function openEdit(token: any) { editTarget.value = token; editModels.value = token.models ?? ''; editQuota.value = token.quota_limit ?? 0; editShow.value = true }
async function doEdit() {
  if (!editTarget.value) return
  editSaving.value = true
  try {
    const res = await tokenApi.update(editTarget.value.id, { models: editModels.value, quota: editQuota.value } as any)
    if (res?.success) { appStore.toastSuccess(t('updateSuccess')); editShow.value = false; await fetchTokens() } else appStore.toastError((res as any)?.detail || 'Update failed')
  } catch { appStore.toastError('Update failed') } finally { editSaving.value = false }
}
function confirmDelete(token: any) { deleteTarget.value = token; deleteShow.value = true }
async function doDelete() {
  if (!deleteTarget.value) return
  try {
    const res = await tokenApi.delete(deleteTarget.value.id)
    if (res?.success) { appStore.toastSuccess(t('deleted')); await fetchTokens() } else appStore.toastError((res as any)?.detail || 'Delete failed')
  } catch { appStore.toastError('Delete failed') } finally { deleteTarget.value = null }
}
function onPageSizeChange(size: number) { pageSize.value = size; currentPage.value = 1 }

onMounted(async () => {
  await fetchTokens()
  try { const res = await settingsApi.public(); if (res.success && res.data && (res.data as any).all_models) allModels.value = (res.data as any).all_models } catch {}
  const search = (route.query as any).search
  if (search) { searchQuery.value = search; appStore.setGlobalSearchQuery('') }
})
</script>

<style scoped>
.tokens-view { padding: 4px; }
.view-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.view-title { font-size: 20px; font-weight: 600; margin: 0; }
.token-list { display: flex; flex-direction: column; gap: 12px; }
.token-card { transition: box-shadow 0.2s; }
.token-card:hover { box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
.token-card__body { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.token-card__info { flex: 1; }
.token-card__name { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.token-name { font-weight: 600; font-size: 15px; }
.token-card__key-row { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.token-key-label { font-size: 12px; color: var(--n-text-color-3); }
.token-key { font-size: 12px; background: var(--n-color-embedded); padding: 2px 8px; border-radius: 4px; }
.token-key--clickable { cursor: pointer; }
.token-card__meta { display: flex; gap: 16px; font-size: 12px; color: var(--n-text-color-3); }
.token-card__actions { display: flex; gap: 6px; flex-wrap: wrap; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 16px; }
</style>
