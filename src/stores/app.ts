import { defineStore } from 'pinia'
import { ref } from 'vue'
import { versionApi } from '@/utils/api'
import type { Toast } from '@/types'

let toastId = 0

export const useAppStore = defineStore('app', () => {
  // ========== State ==========
  const isDark = ref(localStorage.getItem('lite_dark') === 'true')
  const sidebarOpen = ref(true)
  const globalSearchQuery = ref('')
  const currentVersion = ref('')
  const toasts = ref<Toast[]>([])

  // ========== Actions ==========
  function toggleDarkMode() {
    isDark.value = !isDark.value
    localStorage.setItem('lite_dark', String(isDark.value))
  }

  function setGlobalSearchQuery(query: string) {
    globalSearchQuery.value = query
  }

  function addToast(type: Toast['type'], message: string, duration = 3000) {
    const id = ++toastId
    toasts.value.push({ id, type, message, duration })
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration)
    }
  }

  function toastError(message: string, duration?: number) {
    addToast('error', message, duration)
  }

  function toastSuccess(message: string, duration?: number) {
    addToast('success', message, duration)
  }

  function toastInfo(message: string, duration?: number) {
    addToast('info', message, duration)
  }

  function removeToast(id: number) {
    const idx = toasts.value.findIndex((t) => t.id === id)
    if (idx !== -1) toasts.value.splice(idx, 1)
  }

  function openSidebar() {
    sidebarOpen.value = true
  }

  function closeSidebar() {
    sidebarOpen.value = false
  }

  async function fetchVersion() {
    try {
      const res = await versionApi.get()
      if (res.success && res.data) {
        currentVersion.value = res.data.version
      }
    } catch {
      // ignore
    }
  }

  return {
    isDark,
    sidebarOpen,
    globalSearchQuery,
    currentVersion,
    toasts,
    toggleDarkMode,
    setGlobalSearchQuery,
    addToast,
    toastError,
    toastSuccess,
    toastInfo,
    removeToast,
    openSidebar,
    closeSidebar,
    fetchVersion,
  }
})
