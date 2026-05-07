<template>
  <div class="users-view">
    <n-spin :show="loading">
      <div v-if="!loading">
        <div class="view-header">
          <h2 class="view-title">{{ t('users') }}</h2>
        </div>

        <div class="filter-bar">
          <div class="filter-row">
            <n-input
              v-model:value="searchQuery"
              :placeholder="t('searchUsers')"
              clearable
              style="width: 220px"
            >
              <template #prefix><span style="opacity: 0.5">🔍</span></template>
            </n-input>
            <n-select
              v-model:value="roleFilter"
              :options="roleOptions"
              :placeholder="t('role')"
              clearable
              style="width: 140px"
            />
            <n-select
              v-model:value="statusFilter"
              :options="statusOptions"
              :placeholder="t('status')"
              clearable
              style="width: 140px"
            />
            <n-select
              v-model:value="groupFilter"
              :options="groupOptions"
              :placeholder="t('group')"
              clearable
              style="width: 160px"
            />
          </div>
        </div>

        <!-- Batch actions bar -->
        <div v-if="selectedIds.size > 0" class="batch-bar">
          <n-space align="center" :size="12">
            <n-checkbox :checked="isAllSelected" :indeterminate="isSomeSelected" @update:checked="toggleSelectAll" />
            <span class="batch-text">{{ t('selected') }}: {{ selectedIds.size }}</span>
            <n-button size="small" type="success" @click="batchToggle(true)">{{ t('batchEnable') }}</n-button>
            <n-button size="small" type="warning" @click="batchToggle(false)">{{ t('batchDisable') }}</n-button>
          </n-space>
        </div>

        <!-- User list -->
        <div v-if="pagedUsers.length > 0" class="user-list">
          <n-card
            v-for="user in pagedUsers"
            :key="user.id"
            class="user-card"
            size="small"
          >
            <div class="user-card__header" @click="toggleExpand(user)">
              <div class="user-card__left">
                <n-checkbox
                  :checked="selectedIds.has(user.id)"
                  @update:checked="(val: boolean) => toggleSelect(user.id, val)"
                  @click.stop
                />
                <span class="user-card__name">{{ user.username }}</span>
                <n-tag :type="roleTagType(user.role)" size="small" round>{{ user.role }}</n-tag>
                <n-tag :type="user.enabled ? 'success' : 'error'" size="small" round>{{ user.enabled ? t('enabled') : t('disabled') }}</n-tag>
                <n-tag v-if="user.group_name" size="small" type="info" round>{{ user.group_name }}</n-tag>
                <n-tag
                  v-for="(ug, idx) in (user.upstream_group_names || [])"
                  :key="idx"
                  size="small"
                  type="warning"
                  round
                  style="margin-right: 4px"
                >{{ ug }}</n-tag>
                <span class="user-card__quota">{{ formatQuota(user.token_quota_used) }} / {{ user.token_quota == -1 || user.token_quota === '-1' ? '∞' : formatQuota(user.token_quota) }}</span>
              </div>
              <div class="user-card__right">
                <span :class="['expand-icon', { 'expand-icon--open': expandedIds.has(user.id) }]">▾</span>
              </div>
            </div>

            <transition name="expand">
              <div v-if="expandedIds.has(user.id)" class="user-card__expanded" @click.stop>
                <n-divider style="margin: 12px 0" />

                <div class="edit-toggle-row">
                  <n-space :size="8" align="center">
                    <n-button
                      v-if="!editingIds.has(user.id)"
                      size="small"
                      type="primary"
                      quaternary
                      @click="startEdit(user)"
                    > ✏️ {{ t('edit') }}</n-button>
                    <template v-else>
                      <n-button size="small" type="primary" :loading="savingIds.has(user.id)" @click="saveUser(user)">{{ t('save') }}</n-button>
                      <n-button size="small" @click="cancelEdit(user)"> {{ t('cancel') }}</n-button>
                    </template>
                  </n-space>
                </div>

                <n-form label-placement="left" label-width="140" size="small" class="edit-form">
                  <n-form-item :label="t('role')">
                    <n-select
                      v-model:value="editForms[user.id].role"
                      :options="editRoleOptions"
                      :disabled="!editingIds.has(user.id) || user.id === 1"
                      style="width: 160px"
                    />
                  </n-form-item>
                  <n-form-item :label="t('group')">
                    <n-select
                      v-model:value="editForms[user.id].group_id"
                      :options="editGroupOptions"
                      :disabled="!editingIds.has(user.id)"
                      clearable
                      style="width: 200px"
                    />
                  </n-form-item>
                  <n-form-item :label="t('upstreamGroup')">
                    <n-select
                      v-model:value="editForms[user.id].upstream_group_ids"
                      :options="upstreamGroupOptions"
                      :disabled="!editingIds.has(user.id)"
                      multiple
                      clearable
                      style="width: 200px"
                    />
                  </n-form-item>
                  <n-form-item :label="t('maxTokens')">
                    <n-input-number
                      v-model:value="editForms[user.id].max_tokens"
                      :min="0"
                      :disabled="!editingIds.has(user.id)"
                      style="width: 160px"
                    />
                  </n-form-item>
                  <n-form-item :label="t('rateMode')">
                    <n-radio-group
                      v-model:value="editForms[user.id].rate_mode"
                      :disabled="!editingIds.has(user.id)"
                    >
                      <n-radio value="inherit">{{ t('inherit') || '继承分组' }}</n-radio>
                      <n-radio value="global">RPM/TPM</n-radio>
                      <n-radio value="per_model">{{ t('perModel') || '模型策略' }}</n-radio>
                    </n-radio-group>
                  </n-form-item>
                  <div v-if="editForms[user.id].rate_mode === 'global'" class="form-row">
                    <n-form-item label="RPM" class="form-row-item">
                      <n-input-number v-model:value="editForms[user.id].rpm" :min="-1" :disabled="!editingIds.has(user.id)" placeholder="0" />
                    </n-form-item>
                    <n-form-item label="TPM" class="form-row-item">
                      <n-input-number v-model:value="editForms[user.id].tpm" :min="-1" :disabled="!editingIds.has(user.id)" placeholder="0" />
                    </n-form-item>
                  </div>
                  <n-form-item v-if="editForms[user.id].rate_mode === 'per_model'" :label="t('modelRateLimits')">
                    <n-button size="small" type="primary" ghost :disabled="!editingIds.has(user.id)" @click="openModelRateLimits(user)">
                      {{ modelRateLimitsLabel(user) }}
                    </n-button>
                  </n-form-item>
                  <n-form-item :label="t('allowedModels')">
                    <model-multi-select
                      v-model="editForms[user.id].allowed_models"
                      :all-models="allModels"
                      :disabled="!editingIds.has(user.id)"
                    />
                  </n-form-item>
                </n-form>

                <div class="user-card__actions">
                  <n-space :size="8">
                    <n-button size="small" :type="user.enabled ? 'warning' : 'success'" @click="toggleUserEnabled(user)">{{ user.enabled ? t('disable') : t('enable') }}</n-button>
                    <n-button size="small" type="info" @click="openResetPwd(user)">{{ t('resetPwd') }}</n-button>
                    <n-button size="small" type="primary" ghost @click="openAmount(user, 'recharge')"> + {{ t('recharge') }}</n-button>
                    <n-button size="small" type="warning" ghost @click="openAmount(user, 'deduct')"> − {{ t('deduct') }}</n-button>
                    <n-button size="small" type="info" ghost @click="setUnlimited(user)"> ∞ {{ t('setUnlimited') }}</n-button>
                    <n-button size="small" ghost @click="openAmount(user, 'setQuota')"> 📋 {{ t('setQuota') }}</n-button>
                    <n-button v-if="user.id !== 1" size="small" type="error" ghost @click="openDelete(user)"> 🗑 {{ t('delete') }}</n-button>
                  </n-space>
                </div>
              </div>
            </transition>
          </n-card>
        </div>

        <n-empty v-else :description="t('noUsers')" style="margin-top: 40px" />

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

    <!-- Reset Password Modal -->
    <n-modal
      v-model:show="showResetPwd"
      preset="dialog"
      :title="t('resetPwd')"
      :show-icon="false"
      style="max-width: 420px"
    >
      <div class="reset-pwd-body">
        <p>{{ t('newPwdFor') }} <strong>{{ resetPwdUser?.username }}</strong>:</p>
        <n-input
          v-model:value="newPassword"
          type="password"
          show-password-on="click"
          readonly
          style="margin-top: 8px"
        />
        <n-button size="small" type="primary" secondary style="margin-top: 8px" @click="copyText(newPassword)">
          <template #icon>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </template>
          {{ t('copy') }}
        </n-button>
      </div>
    </n-modal>

    <!-- Amount Modal -->
    <amount-modal
      v-model:show="showAmount"
      :title="amountTitle"
      :min="amountMin"
      @confirm="confirmAmount"
      @cancel="showAmount = false"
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

    <!-- Model Rate Limits Dialog (simplified inline) -->
    <n-modal
      v-model:show="showModelRates"
      preset="dialog"
      :title="t('modelRateLimits')"
      :show-icon="false"
      style="max-width: 600px"
      positive-text="Save"
      negative-text="Cancel"
      @positive-click="saveModelRates"
    >
      <div class="model-rates-section">
        <div v-for="(limits, model) in modelRateLimitsData" :key="model" class="model-rate-row">
          <n-tag size="small" type="info" round style="min-width: 120px">{{ model }}</n-tag>
          <n-input-number v-model:value="limits.rpm" :min="-1" size="small" placeholder="RPM" style="width: 120px" />
          <n-input-number v-model:value="limits.tpm" :min="-1" size="small" placeholder="TPM" style="width: 120px" />
          <n-button size="tiny" type="error" quaternary @click="deleteModelRate(model as string)">✕</n-button>
        </div>
        <n-space style="margin-top: 12px">
          <n-select
            v-model:value="newRateModel"
            :options="poolModels.filter(m => !modelRateLimitsData[m]).map(m => ({ label: m, value: m }))"
            placeholder="Add model"
            size="small"
            filterable
            style="width: 200px"
          />
          <n-button size="small" @click="addModelRate">Add</n-button>
        </n-space>
      </div>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import {
  NSpin, NInput, NSelect, NCheckbox, NButton, NSpace, NTag, NCard,
  NDivider, NForm, NFormItem, NInputNumber, NRadioGroup, NRadio,
  NModal, NPagination, useMessage
} from 'naive-ui'
import { useI18n } from '@/locales'
import { userApi, groupApi, upstreamGroupApi, settingsApi } from '@/utils/api'
import { useAppStore } from '@/stores/app'
import ModelMultiSelect from '@/components/common/ModelMultiSelect.vue'
import AmountModal from '@/components/common/AmountModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const { t } = useI18n()
const appStore = useAppStore()
const message = useMessage()

const loading = ref(true)
const users = ref<any[]>([])
const groups = ref<any[]>([])
const upstreamGroups = ref<any[]>([])
const channels = ref<any[]>([])
const allModels = ref<string[]>([])

const expandedIds = ref(new Set<number>())
const editingIds = ref(new Set<number>())
const savingIds = ref(new Set<number>())
const selectedIds = ref(new Set<number>())
const editForms = reactive<Record<number, any>>({})

const searchQuery = ref('')
const debouncedSearch = ref('')
const roleFilter = ref<string | null>(null)
const statusFilter = ref<string | null>(null)
const groupFilter = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = ref(10)

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, (val) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { debouncedSearch.value = val; currentPage.value = 1 }, 300)
})

const roleOptions = [
  { label: 'admin', value: 'admin' },
  { label: 'operator', value: 'operator' },
  { label: 'user', value: 'user' },
]
const editRoleOptions = [...roleOptions]
const statusOptions = computed(() => [
  { label: t('enabled'), value: 'enabled' },
  { label: t('disabled'), value: 'disabled' },
])
const groupOptions = computed(() => groups.value.map((g: any) => ({ label: g.name, value: g.id })))
const editGroupOptions = computed(() => groups.value.map((g: any) => ({ label: g.name, value: g.id })))
const upstreamGroupOptions = computed(() => upstreamGroups.value.map((g: any) => ({ label: g.name, value: g.id })))

const filteredUsers = computed(() => {
  let result = users.value
  if (debouncedSearch.value) {
    const q = debouncedSearch.value.toLowerCase()
    result = result.filter((u: any) => u.username.toLowerCase().includes(q) || String(u.id).includes(q))
  }
  if (roleFilter.value) result = result.filter((u: any) => u.role === roleFilter.value)
  if (statusFilter.value) {
    const enabled = statusFilter.value === 'enabled'
    result = result.filter((u: any) => u.enabled === enabled)
  }
  if (groupFilter.value != null) result = result.filter((u: any) => u.group_id === groupFilter.value)
  return result
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredUsers.value.length / pageSize.value)))
const pagedUsers = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredUsers.value.slice(start, start + pageSize.value)
})
const isAllSelected = computed(() => pagedUsers.value.length > 0 && pagedUsers.value.every((u: any) => selectedIds.value.has(u.id)))
const isSomeSelected = computed(() => pagedUsers.value.some((u: any) => selectedIds.value.has(u.id)) && !isAllSelected.value)

function formatQuota(val: any): string {
  const num = typeof val === 'string' ? parseInt(val, 10) : val
  if (isNaN(num)) return String(val)
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B'
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M'
  if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K'
  return num.toLocaleString()
}

function roleTagType(role: string): string {
  if (role === 'admin') return 'error'
  if (role === 'operator') return 'warning'
  return 'default'
}

function initEditForm(user: any) {
  editForms[user.id] = {
    role: user.role || 'user',
    group_id: user.group_id ?? null,
    upstream_group_ids: user.upstream_group_ids ?? [],
    max_tokens: user.max_tokens ?? 0,
    rate_mode: user.rate_mode || 'inherit',
    rpm: user.rpm ?? 0,
    tpm: user.tpm ?? 0,
    model_rate_limits: [],
    allowed_models: user.allowed_models || '',
  }
}

function toggleExpand(user: any) {
  if (expandedIds.value.has(user.id)) {
    expandedIds.value.delete(user.id)
    editingIds.value.delete(user.id)
  } else {
    if (!editForms[user.id]) initEditForm(user)
    expandedIds.value.add(user.id)
  }
}

function startEdit(user: any) {
  if (!editForms[user.id]) initEditForm(user)
  editingIds.value.add(user.id)
}

function cancelEdit(user: any) {
  editingIds.value.delete(user.id)
  initEditForm(user)
}

function toggleSelect(id: number, checked: boolean) {
  if (checked) selectedIds.value.add(id)
  else selectedIds.value.delete(id)
}

function toggleSelectAll() {
  if (isAllSelected.value) {
    for (const u of pagedUsers.value) selectedIds.value.delete(u.id)
  } else {
    for (const u of pagedUsers.value) selectedIds.value.add(u.id)
  }
}

async function loadData() {
  loading.value = true
  try {
    const [uRes, gRes, ugRes, chRes] = await Promise.all([
      userApi.list(),
      groupApi.list(),
      upstreamGroupApi.list(),
      (userApi as any).list ? Promise.resolve([]) : Promise.resolve([]),
    ])
    users.value = (uRes as any)?.data || uRes || []
    groups.value = (gRes as any)?.data || gRes || []
    upstreamGroups.value = (ugRes as any)?.data || ugRes || []
    channels.value = (chRes as any)?.data || chRes || []
    for (const u of users.value) {
      if (!editForms[u.id]) initEditForm(u)
    }
  } catch {
    appStore.toastError('Failed to load users')
  } finally {
    loading.value = false
  }
}

async function loadPublicSettings() {
  try {
    const res = await settingsApi.public()
    if (res?.data && (res.data as any).all_models) {
      allModels.value = (res.data as any).all_models
    }
  } catch { /* ignore */ }
}

async function saveUser(user: any) {
  const form = editForms[user.id]
  if (!form) return
  savingIds.value.add(user.id)
  try {
    const data: any = {
      role: form.role,
      group_id: form.group_id,
      upstream_group_ids: form.upstream_group_ids,
      max_tokens: form.max_tokens,
      rate_mode: form.rate_mode,
      rpm: form.rpm,
      tpm: form.tpm,
      allowed_models: form.allowed_models,
    }
    if (form.rate_mode === 'per_model') {
      data.model_rate_limits = users.value.find((u: any) => u.id === user.id)?.model_rate_limits || ''
    } else {
      data.model_rate_limits = ''
    }
    const res = await userApi.update(user.id, data)
    if (res?.success) {
      appStore.toastSuccess(t('saved'))
      editingIds.value.delete(user.id)
      await loadData()
    } else {
      appStore.toastError((res as any)?.detail || 'Save failed')
    }
  } catch {
    appStore.toastError('Save failed')
  } finally {
    savingIds.value.delete(user.id)
  }
}

async function toggleUserEnabled(user: any) {
  try {
    const res = await userApi.toggleEnabled(user.id, !user.enabled)
    if (res?.success) {
      appStore.toastSuccess(user.enabled ? t('disabled') : t('enabled'))
      await loadData()
    } else {
      appStore.toastError((res as any)?.detail || 'Toggle failed')
    }
  } catch {
    appStore.toastError('Toggle failed')
  }
}

// Reset password
const showResetPwd = ref(false)
const resetPwdUser = ref<any>(null)
const newPassword = ref('')

function openResetPwd(user: any) {
  resetPwdUser.value = user
  newPassword.value = ''
  showResetPwd.value = true
  doResetPwd(user)
}

async function doResetPwd(user: any) {
  const pwd = generatePassword()
  try {
    const res = await userApi.resetPassword(user.id, pwd)
    if (res?.success) {
      newPassword.value = pwd
      appStore.toastSuccess(t('resetPwdSuccess'))
    } else {
      appStore.toastError((res as any)?.detail || 'Reset failed')
      showResetPwd.value = false
    }
  } catch {
    appStore.toastError('Reset password failed')
    showResetPwd.value = false
  }
}

function generatePassword(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%'
  let result = ''
  for (let i = 0; i < 16; i++) result += chars.charAt(Math.floor(Math.random() * chars.length))
  return result
}

// Amount modal
const showAmount = ref(false)
const amountMode = ref<'recharge' | 'deduct' | 'setQuota'>('recharge')
const amountUser = ref<any>(null)
const amountTitle = computed(() => {
  if (amountMode.value === 'recharge') return t('recharge')
  if (amountMode.value === 'deduct') return t('deduct')
  return t('setQuota')
})
const amountMin = computed(() => amountMode.value === 'setQuota' ? 0 : 1)

function openAmount(user: any, mode: 'recharge' | 'deduct' | 'setQuota') {
  amountUser.value = user
  amountMode.value = mode
  showAmount.value = true
}

async function confirmAmount(amount: number) {
  if (!amountUser.value) return
  const user = amountUser.value
  try {
    let res: any
    if (amountMode.value === 'recharge') {
      res = await userApi.recharge(user.id, amount)
    } else if (amountMode.value === 'deduct') {
      res = await userApi.deduct(user.id, amount)
    } else {
      res = await userApi.update(user.id, { token_quota: amount })
    }
    if (res?.success) {
      appStore.toastSuccess(t('success'))
      await loadData()
    } else {
      appStore.toastError(res?.detail || 'Operation failed')
    }
  } catch {
    appStore.toastError('Operation failed')
  }
  showAmount.value = false
}

async function setUnlimited(user: any) {
  try {
    const res = await userApi.update(user.id, { token_quota: -1 })
    if (res?.success) {
      appStore.toastSuccess(t('setUnlimited'))
      await loadData()
    } else {
      appStore.toastError((res as any)?.detail || 'Set unlimited failed')
    }
  } catch {
    appStore.toastError('Set unlimited failed')
  }
}

// Delete
const showDelete = ref(false)
const deleteUser = ref<any>(null)

function openDelete(user: any) {
  deleteUser.value = user
  showDelete.value = true
}

async function confirmDelete() {
  if (!deleteUser.value || deleteUser.value.id === 1) return
  try {
    const res = await userApi.delete(deleteUser.value.id)
    if (res?.success) {
      appStore.toastSuccess(t('deleted'))
      expandedIds.value.delete(deleteUser.value.id)
      selectedIds.value.delete(deleteUser.value.id)
      await loadData()
    } else {
      appStore.toastError((res as any)?.detail || 'Delete failed')
    }
  } catch {
    appStore.toastError('Delete failed')
  } finally {
    deleteUser.value = null
  }
}

async function batchToggle(enabled: boolean) {
  const ids = Array.from(selectedIds.value)
  if (ids.length === 0) return
  try {
    let allOk = true
    for (const id of ids) {
      const res = await userApi.toggleEnabled(id, enabled)
      if (!res?.success) allOk = false
    }
    if (allOk) appStore.toastSuccess(t(enabled ? 'batchEnableSuccess' : 'batchDisableSuccess'))
    else appStore.toastWarning('Some operations failed')
    selectedIds.value.clear()
    await loadData()
  } catch {
    appStore.toastError('Batch operation failed')
  }
}

function onPageSizeChange(size: number) {
  pageSize.value = size
  currentPage.value = 1
}

// Model rate limits dialog
const showModelRates = ref(false)
const modelRateLimitsData = reactive<Record<string, { rpm: number; tpm: number }>>({})
const newRateModel = ref<string | null>(null)
const poolModels = computed(() => {
  if (!showModelRates.value) return allModels.value
  const user = users.value.find((u: any) => u.id === currentRateUserId.value)
  if (!user) return allModels.value
  const result = new Set<string>()
  const groupName = user.group_name || ''
  if (user.allowed_models) {
    user.allowed_models.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((m: string) => result.add(m))
  }
  upstreamGroups.value.forEach((ug: any) => {
    const allowedGroups = (ug.allowed_groups || '').split(',').map((s: string) => s.trim()).filter(Boolean)
    if (allowedGroups.includes('__none__')) return
    if (allowedGroups.length === 0 || allowedGroups.includes(groupName) || allowedGroups.includes('*')) {
      if (ug.models) ug.models.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((m: string) => result.add(m))
    }
  })
  channels.value.forEach((ch: any) => {
    if (!ch.alias) return
    const allowedGroups = (ch.allowed_groups || '').split(',').map((s: string) => s.trim()).filter(Boolean)
    if (allowedGroups.includes('__none__')) return
    if (allowedGroups.length === 0 || allowedGroups.includes(groupName) || allowedGroups.includes('*')) {
      result.add(ch.alias.trim())
    }
  })
  return result.size === 0 ? allModels.value : [...result].sort()
})
const currentRateUserId = ref<number | null>(null)

function openModelRateLimits(user: any) {
  currentRateUserId.value = user.id
  showModelRates.value = true
  const existing = parseModelRateLimits(users.value.find((u: any) => u.id === user.id)?.model_rate_limits)
  Object.keys(modelRateLimitsData).forEach(k => delete modelRateLimitsData[k])
  Object.assign(modelRateLimitsData, existing)
}

function parseModelRateLimits(data: any): Record<string, { rpm: number; tpm: number }> {
  try {
    return JSON.parse(data || '{}')
  } catch {
    return {}
  }
}

function modelRateLimitsLabel(user: any): string {
  try {
    const obj = JSON.parse(user.model_rate_limits || '{}')
    const count = Object.keys(obj).length
    return count > 0 ? `${count}个策略` : '点击设置'
  } catch {
    return '点击设置'
  }
}

function addModelRate() {
  if (newRateModel.value && !modelRateLimitsData[newRateModel.value]) {
    modelRateLimitsData[newRateModel.value] = { rpm: 0, tpm: 0 }
    newRateModel.value = null
  }
}

function deleteModelRate(model: string) {
  delete modelRateLimitsData[model]
}

function saveModelRates() {
  if (!currentRateUserId.value) return true
  const user = users.value.find((u: any) => u.id === currentRateUserId.value)
  if (user) {
    user.model_rate_limits = Object.keys(modelRateLimitsData).length > 0 ? JSON.stringify(modelRateLimitsData) : ''
  }
  return true
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    appStore.toastSuccess(t('copied'))
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      appStore.toastSuccess(t('copied'))
    } catch {
      appStore.toastError(t('copyFailed'))
    }
  }
}

onMounted(() => {
  loadData()
  loadPublicSettings()
})
</script>

<style scoped>
.users-view { width: 100%; min-width: 0; }
.view-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.view-title { font-size: 22px; font-weight: 700; color: var(--n-text-color); margin: 0; }
.filter-bar { background: var(--n-color); border: 1px solid var(--n-border-color); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
.filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.batch-bar { display: flex; align-items: center; background: var(--n-color-embedded); border-radius: 10px; padding: 10px 16px; margin-bottom: 12px; animation: fadeIn 0.2s ease-out; }
.batch-text { font-size: 13px; color: var(--n-text-color-2); margin-right: 8px; }
.user-list { display: flex; flex-direction: column; gap: 12px; }
.user-card { border-radius: 10px; transition: transform 0.2s, box-shadow 0.2s; }
.user-card:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.user-card__header { display: flex; justify-content: space-between; align-items: center; gap: 8px; cursor: pointer; user-select: none; }
.user-card__left { display: flex; flex: 1; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.user-card__name { font-size: 15px; font-weight: 600; color: var(--n-text-color); white-space: nowrap; }
.user-card__quota { font-size: 12px; color: var(--n-text-color-3); white-space: nowrap; }
.user-card__right { flex-shrink: 0; }
.expand-icon { font-size: 14px; color: var(--n-text-color-3); transition: transform 0.25s; flex-shrink: 0; }
.expand-icon--open { transform: rotate(180deg); }
.user-card__expanded { animation: fadeIn 0.25s ease-out; }
.edit-toggle-row { margin-bottom: 12px; }
.form-row { display: flex; gap: 16px; }
.form-row-item { flex: 1; }
.model-rates-section { width: 100%; }
.model-rate-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.user-card__actions { display: flex; flex-wrap: wrap; margin-top: 16px; }
.pagination-wrap { display: flex; justify-content: center; margin-top: 24px; }
.reset-pwd-body { padding: 4px 0; }
.expand-enter-active { animation: expandIn 0.25s ease-out; }
.expand-leave-active { animation: expandIn 0.2s ease-in reverse; }
@keyframes expandIn { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 1200px; } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@media (max-width: 600px) {
  .user-card__left { gap: 4px; }
  .form-row { flex-direction: column; gap: 0; }
  .model-rate-row { flex-wrap: wrap; }
}
</style>
