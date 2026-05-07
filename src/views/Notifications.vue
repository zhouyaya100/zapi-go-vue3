<template>
  <div class="notifications-view">
    <n-spin :show="loading">
      <div v-if="!loading">
        <div class="view-header">
          <h2 class="view-title">
            {{ t('notifications') }}
            <n-badge v-if="unreadCount > 0" :value="unreadCount" :max="99" style="margin-left: 8px" />
          </h2>
          <n-space :size="12" align="center">
            <n-button v-if="activeTab === 'inbox' && unreadCount > 0" size="small" type="info" ghost @click="markAllRead"> ✅ {{ t('markAllRead') }}</n-button>
            <n-button v-if="isAdmin" type="primary" @click="showSend = true"> ✉️ {{ t('sendNotif') }}</n-button>
          </n-space>
        </div>

        <n-tabs v-model:value="activeTab" type="line" @update:value="onTabChange">
          <!-- Inbox Tab -->
          <n-tab-pane name="inbox" :tab="t('inboxTab')">
            <div class="filter-bar">
              <n-space :size="12" align="center">
                <n-select
                  v-model:value="inboxFilter.category"
                  :options="categoryFilterOptions"
                  :placeholder="t('filterCategory')"
                  size="small"
                  style="width: 160px"
                  clearable
                  @update:value="loadInbox"
                />
                <n-select
                  v-model:value="inboxFilter.read"
                  :options="readFilterOptions"
                  :placeholder="t('filterRead')"
                  size="small"
                  style="width: 140px"
                  clearable
                  @update:value="loadInbox"
                />
              </n-space>
            </div>

            <div v-if="inboxList.length > 0" class="notif-list">
              <n-card
                v-for="item in inboxList"
                :key="item.id"
                :class="['notif-card', { 'notif-unread': !item.read }]"
                size="small"
                @click="markRead(item)"
              >
                <div class="notif-inner" :style="{ borderLeftColor: getCategoryColor(item.category) }">
                  <div class="notif-header">
                    <n-space :size="8" align="center">
                      <n-tag :type="getCategoryTagType(item.category)" size="small" round>{{ getCategoryLabel(item.category) }}</n-tag>
                      <span class="notif-title">{{ item.title }}</span>
                      <n-tag v-if="!item.read" type="warning" size="tiny" round>new</n-tag>
                    </n-space>
                    <n-space :size="8" align="center">
                      <span class="notif-time">{{ formatTime(item.created_at) }}</span>
                      <n-button size="tiny" type="error" ghost quaternary @click.stop="openDeleteInbox(item)"> 🗑️ </n-button>
                    </n-space>
                  </div>
                  <div class="notif-content">{{ item.content }}</div>
                  <div v-if="item.sender_name" class="notif-sender">{{ t('from') }}: {{ item.sender_name }}</div>
                </div>
              </n-card>
            </div>
            <n-empty v-else :description="t('noNotifications')" style="margin-top: 32px" />

            <div v-if="inboxList.length > 0" class="load-more-wrap">
              <n-button v-if="inboxList.length < inboxTotal" :loading="loadingMore" block @click="loadMoreInbox">
                {{ t('loadMore') }} ({{ inboxList.length }}/{{ inboxTotal }})
              </n-button>
              <span v-else class="no-more-text">{{ t('noMore') }}</span>
            </div>
          </n-tab-pane>

          <!-- Sent Tab (admin only) -->
          <n-tab-pane v-if="isAdmin" name="sent" :tab="t('sentTab')">
            <div class="filter-bar">
              <n-space :size="12" align="center">
                <n-select
                  v-model:value="sentFilter.category"
                  :options="categoryFilterOptions"
                  :placeholder="t('filterCategory')"
                  size="small"
                  style="width: 160px"
                  clearable
                  @update:value="loadSent"
                />
              </n-space>
            </div>

            <div v-if="sentList.length > 0" class="notif-list">
              <n-card
                v-for="item in sentList"
                :key="item.id"
                class="notif-card"
                size="small"
              >
                <div class="notif-inner" :style="{ borderLeftColor: getCategoryColor(item.category) }">
                  <div class="notif-header">
                    <n-space :size="8" align="center">
                      <n-tag :type="getCategoryTagType(item.category)" size="small" round>{{ getCategoryLabel(item.category) }}</n-tag>
                      <span class="notif-title">{{ item.title }}</span>
                    </n-space>
                    <n-space :size="8" align="center">
                      <span class="notif-time">{{ formatTime(item.created_at) }}</span>
                      <n-button size="tiny" type="error" ghost quaternary @click.stop="openDeleteSent(item)"> 🗑️ </n-button>
                    </n-space>
                  </div>
                  <div class="notif-content">{{ item.content }}</div>
                </div>
              </n-card>
            </div>
            <n-empty v-else :description="t('noNotifications')" style="margin-top: 32px" />

            <div v-if="sentList.length > 0" class="load-more-wrap">
              <n-button v-if="sentList.length < sentTotal" :loading="loadingMore" block @click="loadMoreSent">
                {{ t('loadMore') }} ({{ sentList.length }}/{{ sentTotal }})
              </n-button>
              <span v-else class="no-more-text">{{ t('noMore') }}</span>
            </div>
          </n-tab-pane>
        </n-tabs>
      </div>
    </n-spin>

    <!-- Send Notification Modal -->
    <n-modal
      v-model:show="showSend"
      preset="dialog"
      :title="t('sendNotif')"
      :show-icon="false"
      style="max-width: 520px"
      :positive-text="t('send')"
      :negative-text="t('cancel')"
      :loading="sending"
      @positive-click="handleSend"
      @negative-click="showSend = false"
    >
      <n-form label-placement="left" label-width="100" size="small" style="margin-top: 12px">
        <n-form-item :label="t('notifTitle')">
          <n-input v-model:value="sendForm.title" :placeholder="t('notifTitlePh')" />
        </n-form-item>
        <n-form-item :label="t('notifContent')">
          <n-input v-model:value="sendForm.content" type="textarea" :autosize="{ minRows: 3, maxRows: 8 }" :placeholder="t('notifContentPh')" />
        </n-form-item>
        <n-form-item :label="t('notifCategory')">
          <n-select v-model:value="sendForm.category" :options="categoryOptions" style="width: 100%" />
        </n-form-item>
        <n-form-item :label="t('targetType') || 'Target'">
          <n-select v-model:value="sendForm.mode" :options="targetTypeOptions" style="width: 100%" />
        </n-form-item>
        <n-form-item v-if="sendForm.mode === 'single'" :label="t('selectUser')">
          <n-select v-model:value="sendForm.receiver_id" :options="userOptions" filterable :placeholder="t('selectUser')" style="width: 100%" />
        </n-form-item>
        <n-form-item v-if="sendForm.mode === 'batch'" :label="t('selectUsers')">
          <n-select v-model:value="sendForm.receiver_ids" :options="userOptions" filterable multiple :placeholder="t('selectUsers')" style="width: 100%" />
        </n-form-item>
      </n-form>
    </n-modal>

    <!-- Delete Confirm Modal -->
    <n-modal
      v-model:show="showDeleteConfirm"
      preset="dialog"
      :title="t('deleteConfirmTitle')"
      type="error"
      :positive-text="t('confirm')"
      :negative-text="t('cancel')"
      @positive-click="confirmDelete"
      @negative-click="showDeleteConfirm = false"
    >
      {{ t('deleteNotifConfirm') }}
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  NSpin, NButton, NSpace, NTag, NCard, NTabs, NTabPane,
  NSelect, NInput, NForm, NFormItem, NBadge, NModal, useMessage
} from 'naive-ui'
import { useI18n } from '@/locales'
import { notificationApi, userApi } from '@/utils/api'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const appStore = useAppStore()
const authStore = useAuthStore()

const isAdmin = computed(() => authStore.isAdminOrOperator)
const PAGE_SIZE = 30

const loading = ref(true)
const loadingMore = ref(false)
const activeTab = ref('inbox')
const inboxList = ref<any[]>([])
const inboxTotal = ref(0)
const sentList = ref<any[]>([])
const sentTotal = ref(0)
const unreadCount = ref(0)

const inboxFilter = ref<{ category: string; read: string }>({ category: '', read: '' })
const sentFilter = ref<{ category: string }>({ category: '' })

const showSend = ref(false)
const sending = ref(false)
const sendForm = ref({
  title: '',
  content: '',
  category: 'info',
  mode: 'broadcast',
  receiver_id: null as number | null,
  receiver_ids: [] as number[],
})
const users = ref<any[]>([])

const showDeleteConfirm = ref(false)
const deleteTarget = ref<{ type: 'inbox' | 'sent'; id: number } | null>(null)

const categoryOptions = computed(() => [
  { label: t('infoNotif'), value: 'info' },
  { label: t('faultNotif'), value: 'fault' },
  { label: t('recoveryNotif'), value: 'recovery' },
])
const categoryFilterOptions = computed(() => [
  { label: t('allCategories'), value: '' },
  { label: t('infoNotif'), value: 'info' },
  { label: t('faultNotif'), value: 'fault' },
  { label: t('recoveryNotif'), value: 'recovery' },
])
const readFilterOptions = computed(() => [
  { label: t('allReadStatus'), value: '' },
  { label: t('unreadStatus'), value: 'false' },
  { label: t('readStatus'), value: 'true' },
])
const targetTypeOptions = computed(() => [
  { label: t('broadcastAll'), value: 'broadcast' },
  { label: t('singleUser'), value: 'single' },
  { label: t('batchUsers'), value: 'batch' },
])
const userOptions = computed(() => users.value.map((u: any) => ({ label: `${u.username} (ID: ${u.id})`, value: u.id })))

function getCategoryColor(cat: string): string {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  switch (cat) {
    case 'fault': return isDark ? '#e8566e' : '#d03050'
    case 'recovery': return isDark ? '#36d399' : '#18a058'
    default: return isDark ? '#4da6f5' : '#2080f0'
  }
}
function getCategoryTagType(cat: string): string {
  switch (cat) { case 'fault': return 'error'; case 'recovery': return 'success'; default: return 'info' }
}
function getCategoryLabel(cat: string): string {
  switch (cat) { case 'fault': return t('faultNotif'); case 'recovery': return t('recoveryNotif'); default: return t('infoNotif') }
}
function formatTime(dt: string): string {
  return dt ? new Date(dt).toLocaleString() : '-'
}

async function loadInbox(append = false) {
  if (append) loadingMore.value = true
  else loading.value = true
  const offset = append ? inboxList.value.length : 0
  try {
    const params: any = { limit: PAGE_SIZE, offset }
    if (inboxFilter.value.category) params.category = inboxFilter.value.category
    if (inboxFilter.value.read) params.read = inboxFilter.value.read
    const res = await notificationApi.list(params)
    if (res) {
      const data = (res as any).data || res
      if (append) inboxList.value = [...inboxList.value, ...(data.items || data || [])]
      else inboxList.value = data.items || data || []
      inboxTotal.value = data.total || inboxList.value.length
    }
  } catch {
    appStore.toastError('Failed to load notifications')
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

async function loadSent(append = false) {
  loadingMore.value = true
  const offset = append ? sentList.value.length : 0
  try {
    const params: any = { limit: PAGE_SIZE, offset }
    if (sentFilter.value.category) params.category = sentFilter.value.category
    const res = await notificationApi.sent(params)
    if (res) {
      const data = (res as any).data || res
      if (append) sentList.value = [...sentList.value, ...(data.items || data || [])]
      else sentList.value = data.items || data || []
      sentTotal.value = data.total || sentList.value.length
    }
  } catch {
    appStore.toastError('Failed to load sent notifications')
  } finally {
    loadingMore.value = false
  }
}

async function loadUnreadCount() {
  try {
    const res = await notificationApi.unreadCount()
    if (res && (res as any).data) unreadCount.value = (res as any).data.count
  } catch { /* ignore */ }
}

async function markRead(item: any) {
  if (item.read) return
  try {
    const res = await notificationApi.markRead(item.id)
    if (res?.success) {
      item.read = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
  } catch { /* ignore */ }
}

async function markAllRead() {
  try {
    const res = await notificationApi.markAllRead()
    if (res?.success) {
      inboxList.value.forEach((item: any) => { item.read = true })
      unreadCount.value = 0
      appStore.toastSuccess(t('markAllRead'))
    }
  } catch {
    appStore.toastError('Failed to mark all read')
  }
}

function onTabChange(tab: string) {
  if (tab === 'sent' && sentList.value.length === 0) loadSent(false)
}

function loadMoreInbox() { loadInbox(true) }
function loadMoreSent() { loadSent(true) }

function openDeleteInbox(item: any) {
  deleteTarget.value = { type: 'inbox', id: item.id }
  showDeleteConfirm.value = true
}

function openDeleteSent(item: any) {
  deleteTarget.value = { type: 'sent', id: item.id }
  showDeleteConfirm.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value) return true
  const { type, id } = deleteTarget.value
  try {
    const res = type === 'inbox' ? await notificationApi.delete(id) : await notificationApi.deleteSent(id)
    if (res?.success) {
      appStore.toastSuccess(t('notifDeleted'))
      if (type === 'inbox') {
        const item = inboxList.value.find((n: any) => n.id === id)
        inboxList.value = inboxList.value.filter((n: any) => n.id !== id)
        inboxTotal.value = Math.max(0, inboxTotal.value - 1)
        if (item && !item.read) unreadCount.value = Math.max(0, unreadCount.value - 1)
      } else {
        sentList.value = sentList.value.filter((n: any) => n.id !== id)
        sentTotal.value = Math.max(0, sentTotal.value - 1)
      }
    } else {
      appStore.toastError((res as any)?.detail || 'Failed to delete notification')
    }
  } catch {
    appStore.toastError('Failed to delete notification')
  } finally {
    deleteTarget.value = null
  }
  return true
}

async function handleSend() {
  if (!sendForm.value.title.trim() || !sendForm.value.content.trim()) {
    appStore.toastError('Title and content are required')
    return false
  }
  sending.value = true
  try {
    const data: any = {
      title: sendForm.value.title,
      content: sendForm.value.content,
      category: sendForm.value.category,
      mode: sendForm.value.mode,
      receiver_id: sendForm.value.mode === 'single' ? sendForm.value.receiver_id : null,
      receiver_ids: sendForm.value.mode === 'batch' ? sendForm.value.receiver_ids : undefined,
    }
    let res: any
    if (sendForm.value.mode === 'batch') {
      res = await notificationApi.sendBatch(data)
    } else {
      res = await notificationApi.send(data)
    }
    if (res?.success) {
      appStore.toastSuccess(t('sendSuccess'))
      showSend.value = false
      sendForm.value = { title: '', content: '', category: 'info', mode: 'broadcast', receiver_id: null, receiver_ids: [] }
      if (activeTab.value === 'sent') loadSent(false)
    } else {
      appStore.toastError(res?.detail || 'Failed to send notification')
      return false
    }
  } catch {
    appStore.toastError('Failed to send notification')
    return false
  } finally {
    sending.value = false
  }
  return true
}

onMounted(async () => {
  if (isAdmin.value) {
    try {
      const res = await userApi.list()
      users.value = (res as any)?.data || res || []
    } catch { /* ignore */ }
  }
  await Promise.all([loadInbox(false), loadUnreadCount()])
})
</script>

<style scoped>
.notifications-view { width: 100%; min-width: 0; }
.view-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.view-title { font-size: 22px; font-weight: 700; color: var(--n-text-color); margin: 0; display: flex; align-items: center; }
.filter-bar { background: var(--n-color); border: 1px solid var(--n-border-color); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
.notif-list { display: flex; flex-direction: column; gap: 10px; }
.notif-card { border-radius: 10px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; }
.notif-card:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.notif-unread { border-left: 3px solid #2080f0; }
.notif-inner { border-left: 4px solid; border-radius: 4px; padding-left: 12px; }
.notif-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.notif-title { font-weight: 600; color: var(--n-text-color); }
.notif-time { font-size: 12px; color: var(--n-text-color-3); }
.notif-content { font-size: 14px; color: var(--n-text-color-2); margin-top: 6px; line-height: 1.5; }
.notif-sender { font-size: 12px; color: var(--n-text-color-3); margin-top: 4px; }
.load-more-wrap { display: flex; justify-content: center; margin-top: 20px; }
.no-more-text { font-size: 13px; color: var(--n-text-color-3); }
</style>
