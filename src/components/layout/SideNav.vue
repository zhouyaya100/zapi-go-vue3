<template>
  <div class="sidenav" :class="{ 'sidenav--collapsed': !appStore.sidebarOpen }">
    <!-- Logo -->
    <div class="sidenav__logo">
      <div class="sidenav__logo-icon">Z</div>
      <div class="sidenav__logo-text">
        <span class="sidenav__logo-name">Zapi</span>
        <span v-if="appStore.currentVersion" class="sidenav__logo-version">v{{ appStore.currentVersion }}</span>
      </div>
    </div>

    <!-- User Info -->
    <div v-if="authStore.currentUser" class="sidenav__user">
      <div class="sidenav__avatar">
        {{ avatarLetter }}
      </div>
      <div class="sidenav__user-info">
        <div class="sidenav__username">{{ authStore.currentUser.username }}</div>
        <n-tag :type="roleTagType" size="small" :bordered="false">{{ roleLabel }}</n-tag>
      </div>
    </div>

    <!-- Menu -->
    <div class="sidenav__menu">
      <n-menu
        :options="menuOptions"
        :value="activeKey"
        :collapsed="false"
        :indent="24"
        @update:value="handleMenuSelect"
      />
    </div>

    <!-- Bottom Actions -->
    <div class="sidenav__actions">
      <div class="sidenav__actions-row">
        <n-tooltip trigger="hover">
          <template #trigger>
            <n-badge :value="unreadCount" :max="99" :show="unreadCount > 0">
              <n-button quaternary circle size="small" @click="goNotifications">
                <template #icon>
                  <n-icon><notifications-outline /></n-icon>
                </template>
              </n-button>
            </n-badge>
          </template>
          {{ t('notifications') }}
        </n-tooltip>

        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button quaternary circle size="small" @click="toggleLocale">
              <span class="sidenav__lang-btn">{{ isZh ? 'EN' : '中' }}</span>
            </n-button>
          </template>
          {{ isZh ? 'English' : '中文' }}
        </n-tooltip>

        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button quaternary circle size="small" @click="appStore.toggleDarkMode()">
              <template #icon>
                <n-icon>
                  <sunny-outline v-if="appStore.isDark" />
                  <moon-outline v-else />
                </n-icon>
              </template>
            </n-button>
          </template>
          {{ t('darkMode') }}
        </n-tooltip>

        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button quaternary circle size="small" @click="showChangePwd = true">
              <template #icon>
                <n-icon><lock-closed-outline /></n-icon>
              </template>
            </n-button>
          </template>
          {{ t('changePwd') }}
        </n-tooltip>

        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button quaternary circle size="small" @click="handleLogout">
              <template #icon>
                <n-icon><log-out-outline /></n-icon>
              </template>
            </n-button>
          </template>
          {{ t('logout') }}
        </n-tooltip>
      </div>
    </div>

    <!-- Change Password Modal -->
    <n-modal
      v-model:show="showChangePwd"
      preset="card"
      :title="t('changePwd')"
      style="max-width: 420px; width: 90vw;"
      :mask-closable="false"
    >
      <n-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-placement="top">
        <n-form-item :label="t('oldPwd')" path="old_password">
          <n-input
            v-model:value="pwdForm.old_password"
            type="password"
            show-password-on="click"
            :placeholder="t('oldPwd')"
          />
        </n-form-item>
        <n-form-item :label="t('newPwd')" path="new_password">
          <n-input
            v-model:value="pwdForm.new_password"
            type="password"
            show-password-on="click"
            :placeholder="t('newPwd')"
          />
        </n-form-item>
        <n-form-item :label="t('confirmNewPwd')" path="confirm_password">
          <n-input
            v-model:value="pwdForm.confirm_password"
            type="password"
            show-password-on="click"
            :placeholder="t('confirmNewPwd')"
          />
        </n-form-item>
      </n-form>
      <template #action>
        <n-space justify="end">
          <n-button @click="showChangePwd = false">{{ t('cancel') }}</n-button>
          <n-button type="primary" :loading="pwdLoading" @click="handleChangePwd">{{ t('save') }}</n-button>
        </n-space>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  NMenu,
  NTag,
  NButton,
  NIcon,
  NBadge,
  NTooltip,
  NModal,
  NForm,
  NFormItem,
  NInput,
  NSpace,
  useMessage,
  type MenuOption,
  type FormRules,
  type FormInst,
} from 'naive-ui'
import {
  SpeedometerOutline,
  ServerOutline,
  GitMergeOutline,
  PeopleOutline,
  PersonOutline,
  KeyOutline,
  DocumentTextOutline,
  BarChartOutline,
  NotificationsOutline,
  BookOutline,
  SettingsOutline,
  SunnyOutline,
  MoonOutline,
  LockClosedOutline,
  LogOutOutline,
} from '@vicons/ionicons5'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/locales'
import { notificationApi } from '@/utils/api'
const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const authStore = useAuthStore()
const { t, toggleLocale, isZh } = useI18n()
const message = useMessage()

// ========== Unread count ==========
const unreadCount = ref(0)
let pollTimer: ReturnType<typeof setInterval> | null = null

async function fetchUnread() {
  try {
    const res = await notificationApi.list({ page: 1, page_size: 1, read: false })
    if (res.success && res.data) {
      unreadCount.value = res.data.total
    }
  } catch {
    // ignore
  }
}

onMounted(() => {
  fetchUnread()
  pollTimer = setInterval(fetchUnread, 60000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})

// ========== Computed ==========
const avatarLetter = computed(() => {
  const name = authStore.currentUser?.username || ''
  return name.charAt(0).toUpperCase() || 'U'
})

const roleLabel = computed(() => {
  const role = authStore.currentUser?.role
  if (authStore.isSuperAdmin) return 'Super Admin'
  if (role === 'admin') return 'Admin'
  if (role === 'operator') return t('operator')
  return 'User'
})

const roleTagType = computed<'success' | 'warning' | 'info' | 'default'>(() => {
  if (authStore.isSuperAdmin || authStore.isAdmin) return 'success'
  if (authStore.isOperator) return 'warning'
  return 'info'
})

const activeKey = computed(() => route.path)

// ========== Menu ==========
function renderIcon(icon: any) {
  return () => h(NIcon, null, { default: () => h(icon) })
}

const menuOptions = computed<MenuOption[]>(() => {
  const role = authStore.currentUser?.role
  const isSuperAdmin = authStore.isSuperAdmin

  const adminItems: MenuOption[] = [
    { label: t('dashboard'), key: '/admin/dashboard', icon: renderIcon(SpeedometerOutline) },
    { label: t('channels'), key: '/admin/channels', icon: renderIcon(ServerOutline) },
    { label: t('upstreamGroups'), key: '/admin/upstream-groups', icon: renderIcon(GitMergeOutline) },
    { label: t('groups'), key: '/admin/groups', icon: renderIcon(PeopleOutline) },
    { label: t('users'), key: '/admin/users', icon: renderIcon(PersonOutline) },
    { label: t('tokens'), key: '/admin/tokens', icon: renderIcon(KeyOutline) },
    { label: t('logs'), key: '/admin/logs', icon: renderIcon(DocumentTextOutline) },
    { label: t('usage'), key: '/admin/usage', icon: renderIcon(BarChartOutline) },
  ]

  const sharedItems: MenuOption[] = [
    { label: t('myTokens'), key: '/user/my-tokens', icon: renderIcon(KeyOutline) },
    { label: t('myUsage'), key: '/user/my-usage', icon: renderIcon(BarChartOutline) },
    { label: t('notifications'), key: '/notifications', icon: renderIcon(NotificationsOutline) },
    { label: t('guide'), key: '/guide', icon: renderIcon(BookOutline) },
  ]

  if (isSuperAdmin) {
    sharedItems.push({ label: t('settings'), key: '/admin/settings', icon: renderIcon(SettingsOutline) })
  }

  const operatorItems: MenuOption[] = [
    { label: t('dashboard'), key: '/operator/dashboard', icon: renderIcon(SpeedometerOutline) },
    { label: t('logs'), key: '/operator/logs', icon: renderIcon(DocumentTextOutline) },
    { label: t('usage'), key: '/operator/usage', icon: renderIcon(BarChartOutline) },
  ]

  const userItems: MenuOption[] = [
    { label: t('dashboard'), key: '/user/dashboard', icon: renderIcon(SpeedometerOutline) },
    { label: t('logs'), key: '/user/logs', icon: renderIcon(DocumentTextOutline) },
  ]

  if (role === 'admin') return [...adminItems, ...sharedItems]
  if (role === 'operator') return [...operatorItems, ...sharedItems]
  return [...userItems, ...sharedItems]
})

function handleMenuSelect(key: string) {
  router.push(key)
}

function goNotifications() {
  router.push('/notifications')
}

// ========== Change Password ==========
const showChangePwd = ref(false)
const pwdLoading = ref(false)
const pwdFormRef = ref<FormInst | null>(null)
const pwdForm = ref({
  old_password: '',
  new_password: '',
  confirm_password: '',
})

const pwdRules: FormRules = {
  old_password: [{ required: true, message: '', trigger: 'blur' }],
  new_password: [{ required: true, message: '', trigger: 'blur' }],
  confirm_password: [
    { required: true, message: '', trigger: 'blur' },
    {
      validator: (_rule, value) => {
        if (value && value !== pwdForm.value.new_password) {
          return new Error(t('passwordsNotMatch'))
        }
        return true
      },
      trigger: 'blur',
    },
  ],
}

async function handleChangePwd() {
  try {
    await pwdFormRef.value?.validate()
  } catch {
    return
  }

  if (pwdForm.value.new_password !== pwdForm.value.confirm_password) {
    message.error(t('passwordsNotMatch'))
    return
  }

  pwdLoading.value = true
  try {
    const res = await authStore.changePassword({
      old_password: pwdForm.value.old_password,
      new_password: pwdForm.value.new_password,
    })
    if (res.success) {
      message.success(t('passwordChangedSuccess'))
      showChangePwd.value = false
      pwdForm.value = { old_password: '', new_password: '', confirm_password: '' }
    } else {
      message.error(res.message || t('passwordChangeFailed'))
    }
  } catch {
    message.error(t('passwordChangeFailed'))
  } finally {
    pwdLoading.value = false
  }
}

// ========== Logout ==========
function handleLogout() {
  authStore.logout()
}
</script>

<style scoped>
.sidenav {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 260px;
  min-width: 260px;
  padding: 16px 0;
  overflow: hidden;
  transition: width 0.3s ease, min-width 0.3s ease, opacity 0.3s ease;
  border-right: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
}

.sidenav--collapsed {
  width: 0;
  min-width: 0;
  opacity: 0;
  padding: 0;
  border-right: none;
}

/* Logo */
.sidenav__logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 20px 16px;
  border-bottom: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
  margin-bottom: 8px;
  white-space: nowrap;
}

.sidenav__logo-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #6366f1, #818cf8);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
  flex-shrink: 0;
}

.sidenav__logo-text {
  display: flex;
  flex-direction: column;
}

.sidenav__logo-name {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
}

.sidenav__logo-version {
  font-size: 11px;
  opacity: 0.5;
  line-height: 1.3;
}

/* User */
.sidenav__user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
  margin-bottom: 4px;
  white-space: nowrap;
}

.sidenav__avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1, #a78bfa);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
}

.sidenav__user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}

.sidenav__username {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Menu */
.sidenav__menu {
  flex: 1;
  overflow-y: auto;
  padding: 0 8px;
}

/* Stagger animation for menu items */
.sidenav__menu :deep(.n-menu-item) {
  animation: sidenav-stagger 0.4s ease both;
}

.sidenav__menu :deep(.n-menu-item:nth-child(1)) { animation-delay: 0.05s; }
.sidenav__menu :deep(.n-menu-item:nth-child(2)) { animation-delay: 0.1s; }
.sidenav__menu :deep(.n-menu-item:nth-child(3)) { animation-delay: 0.15s; }
.sidenav__menu :deep(.n-menu-item:nth-child(4)) { animation-delay: 0.2s; }
.sidenav__menu :deep(.n-menu-item:nth-child(5)) { animation-delay: 0.25s; }
.sidenav__menu :deep(.n-menu-item:nth-child(6)) { animation-delay: 0.3s; }
.sidenav__menu :deep(.n-menu-item:nth-child(7)) { animation-delay: 0.35s; }
.sidenav__menu :deep(.n-menu-item:nth-child(8)) { animation-delay: 0.4s; }
.sidenav__menu :deep(.n-menu-item:nth-child(9)) { animation-delay: 0.45s; }
.sidenav__menu :deep(.n-menu-item:nth-child(10)) { animation-delay: 0.5s; }
.sidenav__menu :deep(.n-menu-item:nth-child(11)) { animation-delay: 0.55s; }
.sidenav__menu :deep(.n-menu-item:nth-child(12)) { animation-delay: 0.6s; }
.sidenav__menu :deep(.n-menu-item:nth-child(13)) { animation-delay: 0.65s; }

@keyframes sidenav-stagger {
  from {
    opacity: 0;
    transform: translateX(-12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* Actions */
.sidenav__actions {
  padding: 8px 16px;
  border-top: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
}

.sidenav__actions-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.sidenav__lang-btn {
  font-size: 12px;
  font-weight: 600;
}
</style>
