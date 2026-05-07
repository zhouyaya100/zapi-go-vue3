<template>
  <n-config-provider :theme="theme" :locale="naiveUILocale">
    <n-notification-provider>
      <n-message-provider>
        <n-dialog-provider>
          <n-loading-bar-provider>
            <app-layout />
          </n-loading-bar-provider>
        </n-dialog-provider>
      </n-message-provider>
    </n-notification-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import {
  NConfigProvider,
  NNotificationProvider,
  NMessageProvider,
  NDialogProvider,
  NLoadingBarProvider,
  darkTheme,
  zhCN as naiveZhCN,
  enUS as naiveEnUS,
  type GlobalTheme,
} from 'naive-ui'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/locales'
import AppLayout from '@/components/layout/AppLayout.vue'

const appStore = useAppStore()
const authStore = useAuthStore()
const { currentLocale } = useI18n()

const theme = computed<GlobalTheme | null>(() => (appStore.isDark ? darkTheme : null))

const naiveUILocale = computed(() => (currentLocale.value === 'zh' ? naiveZhCN : naiveEnUS))

// Sync dark class to body for global CSS
watch(
  () => appStore.isDark,
  (isDark) => {
    document.body.classList.toggle('dark', isDark)
    document.body.classList.toggle('light', !isDark)
  },
  { immediate: true },
)

onMounted(() => {
  authStore.restoreSession()
  appStore.fetchVersion()
})
</script>
