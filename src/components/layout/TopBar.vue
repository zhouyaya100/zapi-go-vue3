<template>
  <div class="topbar">
    <div class="topbar__left">
      <n-breadcrumb>
        <n-breadcrumb-item v-for="(crumb, idx) in breadcrumbs" :key="idx">
          <span v-if="idx === breadcrumbs.length - 1">{{ crumb.label }}</span>
          <router-link v-else :to="crumb.path" class="topbar__crumb-link">{{ crumb.label }}</router-link>
        </n-breadcrumb-item>
      </n-breadcrumb>
    </div>

    <div class="topbar__right">
      <n-input
        v-model:value="searchQuery"
        :placeholder="t('globalSearch')"
        size="small"
        clearable
        class="topbar__search"
        @keydown.enter="handleSearch"
      >
        <template #prefix>
          <n-icon :size="14"><search-outline /></n-icon>
        </template>
      </n-input>
      <span v-if="appStore.currentVersion" class="topbar__version">v{{ appStore.currentVersion }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NBreadcrumb, NBreadcrumbItem, NInput, NIcon } from 'naive-ui'
import { SearchOutline } from '@vicons/ionicons5'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from '@/locales'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const authStore = useAuthStore()
const { t } = useI18n()

const searchQuery = ref('')

const breadcrumbs = computed(() => {
  const path = route.path
  const segments = path.split('/').filter(Boolean)
  const result: { label: string; path: string }[] = []

  let cumulative = ''
  for (const seg of segments) {
    cumulative += '/' + seg
    let label = seg
    // Translate known segments
    if (seg === 'admin' || seg === 'operator' || seg === 'user') {
      // skip role prefix in breadcrumb, or show capitalized
      label = seg.charAt(0).toUpperCase() + seg.slice(1)
    } else {
      // Try i18n translation
      const i18nKey = seg.replace(/-./g, (x) => x[1].toUpperCase())
      const translated = t(i18nKey)
      label = translated !== i18nKey ? translated : seg.replace(/-/g, ' ')
    }
    result.push({ label, path: cumulative })
  }

  if (result.length === 0) {
    result.push({ label: 'Home', path: '/' })
  }

  return result
})

function handleSearch() {
  const q = searchQuery.value.trim()
  if (!q) return

  const role = authStore.currentUser?.role

  // sk- prefix: go to tokens page
  if (q.startsWith('sk-')) {
    if (role === 'admin') router.push('/admin/tokens')
    else router.push('/user/my-tokens')
    return
  }

  // Role-based quick navigation
  if (q.toLowerCase() === 'admin' && role === 'admin') {
    router.push('/admin/dashboard')
    return
  }
  if (q.toLowerCase() === 'operator' && (role === 'operator' || role === 'admin')) {
    router.push('/operator/dashboard')
    return
  }
  if (q.toLowerCase() === 'user') {
    router.push('/user/dashboard')
    return
  }

  // Default: navigate based on role
  if (role === 'admin') router.push('/admin/logs')
  else if (role === 'operator') router.push('/operator/logs')
  else router.push('/user/dashboard')

  searchQuery.value = ''
}
</script>

<style scoped>
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 20px;
  border-bottom: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
  flex-shrink: 0;
}

.topbar__left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.topbar__crumb-link {
  color: inherit;
  text-decoration: none;
  opacity: 0.7;
  transition: opacity 0.2s;
}

.topbar__crumb-link:hover {
  opacity: 1;
}

.topbar__right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar__search {
  width: 220px;
}

.topbar__version {
  font-size: 12px;
  opacity: 0.4;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .topbar__search {
    width: 140px;
  }
  .topbar__version {
    display: none;
  }
}
</style>
